import { thread, shutdown } from '@threadlyjs/core'

const sum = thread((bytes) => {
  return bytes.reduce((total, byte) => total + byte, 0)
})

const megabytes = 1
const bytes = new Uint8Array(megabytes * 1024 * 1024).fill(2)
console.log('Initial bytes:', bytes.byteLength)

await sum(bytes)
console.log('After copying:', bytes.byteLength)

const pending = sum.run([bytes], {
  transfer: [bytes.buffer],
})
console.log('After transfer:', bytes.byteLength)
console.log('Sum in worker:', await pending)

await shutdown()
