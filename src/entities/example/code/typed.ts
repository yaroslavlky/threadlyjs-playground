import { thread, shutdown } from '@threadlyjs/core'
import { summarize } from './orders.js'

const filter = thread((query: string): number =>
  summarize(query),
)

try {
  console.log('Matching orders:', await filter('777'))
} finally {
  await shutdown()
}
