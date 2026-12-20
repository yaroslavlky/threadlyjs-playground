export type Level = 'log' | 'info' | 'warn' | 'error'
export type Files = Record<string, string>
export type Program = { files: Files; entry: string; timeout: number }
export type Stage =
  'enqueue' | 'assign' | 'dispatch' | 'result' | 'error' | 'cancel' | 'timeout' | 'full' | 'lost'
export type Trace = {
  type: 'trace'
  stage: Stage
  at: number
  id: number
  worker?: number
  bytes?: number
  handler?: number
  label?: string
}
export type RunEvent =
  | { type: 'compiled'; worker: string; host: string }
  | { type: 'log'; level: Level; text: string; worker?: number }
  | {
      type: 'lifecycle'
      worker: number
      state: 'starting' | 'ready' | 'retired' | 'failed'
      at: number
    }
  | Trace
  | { type: 'done'; duration: number }
  | { type: 'failed'; message: string; line?: number; column?: number; file?: string }
