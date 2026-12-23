import { pool, thread } from '@threadlyjs/core'

const workers = pool({ size: 1, pipeline: true })
const wait = thread(async (ms) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
  return ms
})

try {
  // Warm up the worker before sending the pair.
  await workers.run(wait, [0])

  const first = workers.run(wait, [150])
  const second = workers.run(wait, [50])
  const separate = await Promise.all([first, second])
  console.log('Separate calls', separate.join(', '))

  const together = await workers.batch(wait, [[150], [50]])
  console.log('One batch', together.join(', '))
} finally {
  await workers.close()
}
