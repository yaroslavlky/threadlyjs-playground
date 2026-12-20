import {
  channel,
  barrier,
  thread,
  shutdown,
} from '@threadlyjs/core'

// Keep both handles here. Only numbers go to the workers.
const capacity = 1
const queue = channel(capacity)
const gate = barrier(2)

const square = thread((n) => n * n)

async function producer() {
  for (const n of [2, 3, 4, 5]) {
    await queue.send(n)
    console.log('Sent', n)
  }
  queue.close()
}

async function consumer() {
  let total = 0
  for (;;) {
    const item = await queue.receive()
    if (item.done) break
    total += await square(item.value)
  }
  await gate.wait()
  console.log('Consumer ready')
  return total
}

try {
  const [, a, b] = await Promise.all([
    producer(),
    consumer(),
    consumer(),
  ])
  console.log('Sum of squares:', a + b)
} finally {
  queue.close()
  gate.close()
  await shutdown()
}
