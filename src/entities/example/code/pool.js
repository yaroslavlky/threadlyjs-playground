import { pool, thread } from '@threadlyjs/core'

const size = 2
const workers = pool({ size, maxQueue: 4 })

const scan = thread((query) => {
  let matches = 0
  for (let id = 1; id <= 1_000_000; id++) {
    if (String(id).includes(query)) matches++
  }
  return matches
})

try {
  const jobs = ['777', '123', '88', '42'].map((query) =>
    workers.run(scan, [query]),
  )
  console.log('After submission', workers.stats())
  console.log('Matches', await Promise.all(jobs))
  console.log('After completion', workers.stats())
} finally {
  await workers.close()
}
