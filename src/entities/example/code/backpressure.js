import { pool, thread, ThreadlyError } from '@threadlyjs/core'

const size = 2
const maxQueue = 2
const jobs = 6

const workers = pool({ size, maxQueue })

const processChunk = thread(async (bytes) => {
  await new Promise((resolve) => setTimeout(resolve, 120))
  return bytes[0]
})

try {
  const buffers = Array.from({ length: jobs }, (_, i) =>
    new Uint8Array(4096).fill(i + 1),
  )
  const pending = buffers.map((bytes) =>
    workers.run(processChunk, [bytes], {
      transfer: [bytes.buffer],
    }),
  )
  console.log('After submission', workers.stats())

  // Wait for every call so we can inspect rejected buffers too.
  const results = await Promise.allSettled(pending)
  for (const [i, result] of results.entries()) {
    if (result.status === 'fulfilled') continue
    const error = result.reason
    if (
      !(error instanceof ThreadlyError) ||
      error.code !== 'QUEUE_FULL'
    ) {
      throw error
    }
    console.warn(
      'Job',
      i + 1,
      error.code,
      'retained bytes:',
      buffers[i].byteLength,
    )
  }
  console.log(
    'Accepted:',
    results.filter((r) => r.status === 'fulfilled').length,
  )
} finally {
  await workers.close()
}
