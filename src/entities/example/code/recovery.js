import { pool, thread } from '@threadlyjs/core'

const workers = pool({ size: 1 })
// Throw outside the task to crash the worker itself.
const fail = thread(async () => {
  setTimeout(() => {
    throw new Error('Worker stopped')
  }, 0)
  await new Promise((resolve) => setTimeout(resolve, 500))
})

const ping = thread(() => 'Replacement ready')

try {
  try {
    await workers.run(fail, [])
  } catch (error) {
    console.warn(error.code)
  }
  console.log(await workers.run(ping, []))
} finally {
  await workers.close()
}
