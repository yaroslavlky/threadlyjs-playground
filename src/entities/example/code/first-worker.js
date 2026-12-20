import { thread, shutdown } from '@threadlyjs/core'

const fibonacci = thread(function fib(n) {
  if (n < 2) return n
  return fib(n - 1) + fib(n - 2)
})

// Run three tasks in parallel
const inputs = [32, 34, 36]
const tasks = inputs.map((n) => fibonacci(n))

// Promise.all keeps input order, even if a later task wins.
const results = await Promise.all(tasks)

results.forEach((value, i) => {
  console.log(`fib(${inputs[i]}) = ${value}`)
})

await shutdown()
