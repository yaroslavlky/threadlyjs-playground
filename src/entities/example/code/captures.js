import { thread, shutdown } from '@threadlyjs/core'

// The compiler captures this constant when the task is defined.
const taxRate = 0.2

const total = thread((price) => {
  return Math.round(price * (1 + taxRate))
})

for (const price of [50, 125, 210]) {
  const withTax = await total(price)
  console.log(`$${price} → $${withTax} with tax`)
}

await shutdown()
