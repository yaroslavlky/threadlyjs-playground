import { useCallback, useEffect, useRef, useState } from 'react'
import { execute } from './execute'
import type { RunEvent } from './events'

type Log = Extract<RunEvent, { type: 'log' }>
export type WorkerTrace = { id: number; active: boolean; tasks: number; duration: number }
export interface Run {
  phase: 'idle' | 'running' | 'done' | 'failed' | 'stopped'
  duration: number
  logs: Log[]
  workers: WorkerTrace[]
  generated: string
  line?: number
}

const empty: Run = { phase: 'idle', duration: 0, logs: [], workers: [], generated: '' }

function advance(run: Run, event: RunEvent): Run {
  switch (event.type) {
    case 'compiled':
      return { ...run, generated: event.worker }
    case 'spawn':
      return {
        ...run,
        workers: [...run.workers, { id: event.worker, active: false, tasks: 0, duration: 0 }],
      }
    case 'start':
    case 'finish':
      return {
        ...run,
        workers: run.workers.map((w) => {
          if (w.id !== event.worker) return w
          return event.type === 'start'
            ? { ...w, active: true, tasks: w.tasks + 1 }
            : { ...w, active: false, duration: w.duration + event.duration }
        }),
      }
    case 'log':
      return run.logs.length < 150 ? { ...run, logs: [...run.logs, event] } : run
    case 'failed':
      return {
        ...run,
        phase: 'failed',
        line: event.line,
        logs: [...run.logs, { type: 'log', level: 'error', text: event.message }],
      }
    case 'done':
      return { ...run, phase: 'done', duration: event.duration }
  }
}

export function useExecution(initial: string | null) {
  const [run, setRun] = useState(empty)
  const dispose = useRef<(() => void) | null>(null)

  const start = useCallback((code: string) => {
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
