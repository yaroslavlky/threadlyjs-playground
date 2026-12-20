import { thread, shutdown } from '@threadlyjs/core'

// Change const to let to trigger Cannot capture "limit".
// To fix it, pass the changing limit as an argument.
const limit = 10

const allow = thread((value) => value < limit)

try {
  console.log('Allowed:', await allow(7))
} finally {
  await shutdown()
}
