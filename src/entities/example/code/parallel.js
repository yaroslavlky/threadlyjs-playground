import { parallel, thread, shutdown } from '@threadlyjs/core'

const countPrimes = thread((limit) => {
  const composite = new Uint8Array(limit + 1)
  let count = 0
  for (let n = 2; n <= limit; n++) {
    if (composite[n]) continue
    count++
    for (let k = n * n; k <= limit; k += n) {
      composite[k] = 1
    }
  }
  return count
})

const limits = [1000000, 100000, 500000, 200000]
const concurrency = 2
const counts = await parallel(limits, countPrimes, {
  concurrency,
})

counts.forEach((count, i) => {
  console.log(`Primes up to ${limits[i]}: ${count}`)
})
await shutdown()
