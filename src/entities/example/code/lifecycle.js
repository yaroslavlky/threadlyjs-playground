import { pool, thread, shutdown } from '@threadlyjs/core'

const idleMs = 100
const workers = pool({ size: 1, idleMs })

const next = thread((n) => n + 1)

try {
  await workers.run(next, [1])
  await workers.run(next, [2])
  console.log('After reuse', workers.stats())

  // Will the same worker still be around after this pause?
  await new Promise((resolve) => setTimeout(resolve, 250))
  console.log('After 250 ms', workers.stats())

  const pending = workers.run(next, [3])
  // close() waits for accepted work and refuses new calls.
  const drain = workers.close()
  try {
    await workers.run(next, [4])
  } catch (error) {
    console.warn(error.code)
  }
  console.log('Drained:', await pending)
  await drain

  console.log('Default pool:', await next(4))
  await shutdown()
  console.log('Restarted:', await next(5))
} finally {
  await Promise.all([workers.close(), shutdown()])
}
