import { thread, parallel, shutdown } from '@threadlyjs/core'

const batches = 6

const sample = thread((seed) => {
  let state = seed
  const random = () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967296
  }
  let hits = 0
  // Count points inside a quarter circle of radius 1.
  for (let i = 0; i < 100_000; i++) {
    if (random() ** 2 + random() ** 2 < 1) hits++
  }
  return hits
})

try {
  const hits = await parallel(
    Array.from({ length: batches }, (_, i) => i + 1),
    sample,
  )
  console.log(
    'Estimate of π:',
    (4 * hits.reduce((a, b) => a + b, 0)) / (batches * 100_000),
  )
} finally {
  await shutdown()
}
