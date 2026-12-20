import { actor } from '@threadlyjs/core'

const calls = 66

const counter = await actor(
  class Counter {
    #n = 0
    next() {
      return ++this.#n
    }
  },
)

try {
  const batch = Array.from({ length: calls }, () =>
    counter.next(),
  )
  const results = await Promise.allSettled(batch)
  console.log(
    'Accepted:',
    results.filter((r) => r.status === 'fulfilled').length,
  )
  for (const result of results) {
    if (result.status === 'rejected')
      console.warn(result.reason.message)
  }
  console.log('Next:', await counter.next())
} finally {
  await counter.dispose()
}
