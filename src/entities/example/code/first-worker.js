import { thread, shutdown } from '@threadlyjs/core'

// Move a CPU-heavy function into a worker
const fibonacci = thread(function fib(n) {
  if (n < 2) return n
  return fib(n - 1) + fib(n - 2)
})

// Run three tasks in parallel
const inputs = [32, 34, 36]
const results = await Promise.all(inputs.map((n) => fibonacci(n)))

results.forEach((value, i) => {
  console.log(`fib(${inputs[i]}) = ${value}`)
})

await shutdown()
