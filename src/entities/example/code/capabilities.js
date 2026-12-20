import {
  capabilities,
  thread,
  shutdown,
} from '@threadlyjs/core'

const inspect = thread(() => capabilities())

try {
  console.log('Sandbox caller', capabilities())
  console.log('Task worker', await inspect())
} finally {
  await shutdown()
}
