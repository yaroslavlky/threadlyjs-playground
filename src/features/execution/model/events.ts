export type Level = 'log' | 'info' | 'warn' | 'error'
export type RunEvent =
  | { type: 'compiled'; worker: string }
  | { type: 'log'; level: Level; text: string; worker?: number }
  | { type: 'spawn'; worker: number }
  | { type: 'start'; worker: number }
  | { type: 'finish'; worker: number; duration: number }
  | { type: 'done'; duration: number }
  | { type: 'failed'; message: string; line?: number }
