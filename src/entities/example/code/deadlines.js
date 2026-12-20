import { pool, thread } from '@threadlyjs/core'

const size = 1
const workers = pool({ size })

const wait = thread(async (ms) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
  return 'Finished in ' + ms + ' ms'
})

try {
  const first = workers.run(wait, [400])
  // The deadline includes time spent in the queue.
  const second = workers.run(wait, [10], { timeoutMs: 100 })
  const results = await Promise.allSettled([first, second])
  for (const result of results) {
    if (result.status === 'fulfilled') console.log(result.value)
    else console.warn(result.reason.name, result.reason.message)
  }
  console.log('Pool still works:', await workers.run(wait, [5]))
} finally {
  await workers.close()
}
