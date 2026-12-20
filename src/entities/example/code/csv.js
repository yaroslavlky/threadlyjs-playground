import { thread, parallel, shutdown } from '@threadlyjs/core'
const chunks = 4
// Generated numeric CSV without quoted fields. Split at row boundaries.
const batches = Array.from({ length: chunks }, (_, i) =>
  Array.from({ length: 10000 }, (_, j) => [i * 10000 + j, (j % 5) + 1].join(',')).join('\n'),
)
const analyze = thread((text) => {
  let units = 0
  for (const row of text.split('\n')) units += Number(row.split(',')[1])
  return units
})
try {
  const totals = await parallel(batches, analyze, { concurrency: 2 })
  console.log('Units per batch', totals)
  console.log(
    'Total units:',
    totals.reduce((a, b) => a + b, 0),
  )
} finally {
  await shutdown()
}
