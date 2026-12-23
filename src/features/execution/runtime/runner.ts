import { compile } from '@threadlyjs/compiler'
import { mount } from './node-adapter'
import { javascript, linker, moduleUrl } from './link'
import type { Level, Program, RunEvent, Stage, Trace } from '../model/events'

let emit: (event: RunEvent) => void
let epoch = 0
let tasks = 0
let workers = 0
const ids = new WeakMap<object, number>()
const clock = () => performance.now() - epoch
function trace(stage: Stage, id: number, details: Partial<Trace> = {}) {
  if (id <= 500) emit({ type: 'trace', id, at: clock(), stage, ...details })
  else if (id === 501 && stage !== 'assign' && stage !== 'dispatch')
    emit({ type: 'log', level: 'warn', text: 'Trace limited to 500 calls.' })
}
function observe(stage: Stage, input?: object, transfer?: ArrayBuffer[]) {
  const id = input ? (ids.get(input) ?? ++tasks) : ++tasks
  if (input) ids.set(input, id)
  trace(stage, id, { bytes: transfer?.reduce((sum, b) => sum + b.byteLength, 0) })
}
class TracedWorker extends Worker {
  constructor(url: URL | string, options?: WorkerOptions) {
    super(url, { ...options, type: 'classic' })
    const worker = ++workers
    // A pipelined worker can receive the next request before the first reply.
    const pending = new Map<number, number>()
    let closed = false
    const lifecycle = (state: 'starting' | 'ready' | 'retired' | 'failed') => {
      if (closed) return
      if (state === 'retired' || state === 'failed') {
        closed = true
        for (const id of pending.values()) trace('lost', id, { worker })
        pending.clear()
      }
      if (worker <= 500) emit({ type: 'lifecycle', worker, state, at: clock() })
    }
    lifecycle('starting')
    const terminate = this.terminate.bind(this)
    this.terminate = () => {
      lifecycle('retired')
      terminate()
    }
    this.addEventListener('error', () => lifecycle('failed'))
    const post = this.postMessage.bind(this)
    this.postMessage = (message, options: StructuredSerializeOptions | Transferable[] = {}) => {
      post(message, Array.isArray(options) ? { transfer: options } : options)
      if (message?.type === 'run') {
        const current = ids.get(message.input) ?? ++tasks
        pending.set(message.id, current)
        const label = String(message.key).startsWith('actor:')
          ? String(message.input.method ?? 'constructor').slice(0, 40)
          : undefined
        trace('dispatch', current, { worker, label })
      }
    }
    this.addEventListener('message', (event) => {
      const frame = event.data
      if (frame?.type === 'playground-log' && typeof frame.text === 'string') {
        event.stopImmediatePropagation()
        emit({
          type: 'log',
          worker,
          level: frame.level === 'warn' || frame.level === 'error' ? frame.level : 'log',
          text: frame.text.slice(0, 8000),
        })
      } else if (frame?.type === 'ready') lifecycle('ready')
      else if (frame?.type === 'result' || frame?.type === 'error') {
        const current = pending.get(frame.id)
        if (!current) return
        pending.delete(frame.id)
        trace(frame.type, current, {
          worker,
          handler: Number.isFinite(frame.elapsed) ? frame.elapsed : undefined,
        })
      }
    })
  }
}

// This function also runs inside the generated task module.
function redirectConsole(send: (level: Level, text: string) => void) {
  const format = (value: unknown) => {
    if (value instanceof Error) return value.toString()
    if (typeof value !== 'object' || value === null) return String(value)
    if (ArrayBuffer.isView(value)) return String(value)
    try {
      return JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? String(v) + 'n' : v), 2)
    } catch {
      return String(value)
    }
  }
  let remaining = 100
  for (const level of ['log', 'info', 'warn', 'error'] as const) {
    console[level] = (...values: unknown[]) => {
      if (remaining-- > 0) send(level, values.map(format).join(' ').slice(0, 8000))
      if (remaining === 0) send('warn', 'Console limited to 100 messages.')
    }
  }
}

// Chrome rejects module Worker entry points with opaque blob origins.
// Load the module inside a classic worker and preserve RPCs sent during import.
function taskWorker(module: string, timingCode: string) {
  return moduleUrl(`
    ${timingCode}
    const pending = []
    self.onmessage = event => pending.push(event)
    import(${JSON.stringify(module)}).then(() => {
      self.onmessage = null
      for (const event of pending) self.dispatchEvent(event)
      pending.length = 0
    }).catch(error => setTimeout(() => { throw error }))
  `)
}

async function run({ entry, files }: Program, core: string) {
  mount(files)
  const source = files[entry]!
  const compiled = compile(source, entry, './threadly-worker.js', { workerUrl: true })
  const host = javascript(compiled?.code ?? source, entry)
  const worker = javascript(compiled?.workerCode ?? '', entry)
  emit({ type: 'compiled', host, worker })
  const intercept =
    '(' +
    redirectConsole.toString() +
    ')((level,text)=>postMessage({type:"playground-log",level,text}));'
  // Measure receipt to reply, including time queued inside a pipelined worker.
  const timing = `
   const arrivals = new Map()
   self.addEventListener('message', ({ data }) => {
     if (data?.type === 'run') arrivals.set(data.id, performance.now())
   })
   const sendReply = self.postMessage.bind(self)
   self.postMessage = (data, ...rest) => {
     if (data?.type === 'result' || data?.type === 'error') {
       data.elapsed = performance.now() - arrivals.get(data.id)
       arrivals.delete(data.id)
     }
     sendReply(data, ...rest)
   }
 `
  const wrap = (code: string) => taskWorker(moduleUrl(intercept + '\n' + code), timing)
  const link = linker(files, entry, moduleUrl(core), wrap)
  const main = moduleUrl(link(host, worker ? wrap(link(worker)) : undefined))
  self.Worker = TracedWorker
  Object.assign(self, { __observe: observe })
  redirectConsole((level, text) => emit({ type: 'log', level, text }))
  epoch = performance.now()
  await import(main)
  emit({ type: 'done', duration: clock() })
}

self.onmessage = ({ data, ports }) => {
  self.onmessage = null
  emit = ports[0]!.postMessage.bind(ports[0]!)
  run(data.source, data.core).catch((error) => {
    const line = error?.loc?.line
    emit({
      type: 'failed',
      message: String(error),
      line: Number.isSafeInteger(line) && line > 0 ? line : undefined,
      column: error?.loc?.column,
      file: error?.filename ?? data.source.entry,
    })
  })
}
