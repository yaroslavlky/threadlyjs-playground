import { useCallback, useEffect, useRef, useState } from 'react'
import { execute } from './execute'
import type { RunEvent, Program, Trace } from './events'

type Log = Extract<RunEvent, { type: 'log' }>
export type WorkerTrace = {
  id: number
  state: 'starting' | 'ready' | 'retired' | 'failed'
  created: number
  ready?: number
  ended?: number
}
export interface Run {
  phase: 'idle' | 'running' | 'done' | 'failed' | 'stopped'
  duration: number
  logs: Log[]
  workers: WorkerTrace[]
  host: string
  trace: Trace[]
  file?: string
  column?: number
  generated: string
  line?: number
}

const empty: Run = {
  phase: 'idle',
  duration: 0,
  logs: [],
  workers: [],
  generated: '',
  host: '',
  trace: [],
}

function advance(run: Run, event: RunEvent): Run {
  switch (event.type) {
    case 'compiled':
      return { ...run, generated: event.worker, host: event.host }
    case 'trace':
      return { ...run, trace: [...run.trace, event] }
    case 'lifecycle':
      if (event.state === 'starting')
        return {
          ...run,
          workers: [...run.workers, { id: event.worker, created: event.at, state: event.state }],
        }
      return {
        ...run,
        workers: run.workers.map((w) =>
          w.id === event.worker
            ? {
                ...w,
                state: event.state,
                ...(event.state === 'ready' ? { ready: event.at } : { ended: event.at }),
              }
            : w,
        ),
      }
    case 'log':
      return run.logs.length < 150 ? { ...run, logs: [...run.logs, event] } : run
    case 'failed':
      return {
        ...run,
        phase: 'failed',
        line: event.line,
        column: event.column,
        file: event.file,
        logs: [...run.logs, { type: 'log', level: 'error', text: event.message }],
      }
    case 'done':
      return { ...run, phase: 'done', duration: event.duration }
  }
}

export function useExecution(initial: Program | null) {
  const [run, setRun] = useState(empty)
  const dispose = useRef<(() => void) | null>(null)

  const start = useCallback((code: Program) => {
    dispose.current?.()
    setRun({ ...empty, phase: 'running' })
    dispose.current = execute(code, (event) => setRun((previous) => advance(previous, event)))
  }, [])

  useEffect(() => {
    if (initial !== null) start(initial)
    return () => dispose.current?.()
  }, [initial, start])

  function stop() {
    dispose.current?.()
    setRun((previous) => ({ ...previous, phase: 'stopped' }))
  }

  return { run, start, stop, clear: () => setRun((previous) => ({ ...previous, logs: [] })) }
}
