import { compile } from '@threadlyjs/compiler'
import { parse } from '@babel/parser'
import type { Level, RunEvent } from '../model/events'

let emit: (event: RunEvent) => void

function moduleUrl(code: string) {
  return URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
}

// Rewrite actual module specifiers only. Comments and string literals are user data.
function link(code: string, core: string) {
  const body = parse(code, { sourceType: 'module' }).program.body
  for (const item of body.reverse()) {
    if (
      item.type !== 'ImportDeclaration' &&
      item.type !== 'ExportNamedDeclaration' &&
      item.type !== 'ExportAllDeclaration'
    ) {
      continue
    }
    if (!item.source) continue
    if (item.source.value !== '@threadlyjs/core') {
      throw new Error('Only @threadlyjs/core is available. Put helpers in main.js.')
    }
    code = code.slice(0, item.source.start!) + JSON.stringify(core) + code.slice(item.source.end!)
  }
  return code
}

let workerCount = 0

// Observe the same RPC frames the library sees, without copying arguments or results.
class TracedWorker extends Worker {
  constructor(url: URL | string, options?: WorkerOptions) {
    super(url, { ...options, type: 'classic' })
    const worker = ++workerCount
    emit({ type: 'spawn', worker })
    let start = 0
    const post = this.postMessage.bind(this)
    this.postMessage = (message, options: StructuredSerializeOptions | Transferable[] = {}) => {
      post(message, Array.isArray(options) ? { transfer: options } : options)
      if (message?.type === 'run') {
        start = performance.now()
        emit({ type: 'start', worker })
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
      } else if (frame?.type === 'result' || frame?.type === 'error') {
        emit({ type: 'finish', worker, duration: performance.now() - start })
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
function taskWorker(module: string) {
  return moduleUrl(`
    const pending = []
    self.onmessage = event => pending.push(event)
    import(${JSON.stringify(module)}).then(() => {
      self.onmessage = null
      for (const event of pending) self.dispatchEvent(event)
      pending.length = 0
    }).catch(error => setTimeout(() => { throw error }))
  `)
}

async function run(source: string, core: string) {
  const compiled = compile(source, 'main.js', './threadly-worker.js', { workerUrl: true })
  const runtime = moduleUrl(core)
  let host = compiled?.code ?? source
  emit({ type: 'compiled', worker: compiled?.workerCode ?? '' })
  if (compiled) {
    const intercept =
      '(' +
      redirectConsole.toString() +
      ')((level, text) => postMessage({type: "playground-log", level, text}));'
    const worker = moduleUrl(intercept + '\n' + link(compiled.workerCode, runtime))
    host = host.replace('"./threadly-worker.js"', JSON.stringify(taskWorker(worker)))
  }
  const main = moduleUrl(link(host, runtime))
  self.Worker = TracedWorker
  redirectConsole((level, text) => emit({ type: 'log', level, text }))
  const start = performance.now()
  await import(main)
  emit({ type: 'done', duration: performance.now() - start })
}

self.onmessage = ({ data, ports }) => {
  self.onmessage = null
  const port = ports[0]!
  emit = port.postMessage.bind(port)
  run(data.source, data.core).catch((error) => {
    const line = error?.loc?.line
    emit({
      type: 'failed',
      message: String(error),
      line: Number.isSafeInteger(line) && line > 0 ? line : undefined,
    })
  })
}
