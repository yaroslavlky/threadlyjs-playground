import { actor } from '@threadlyjs/core'

const cart = await actor(
  class Cart {
    #items = []

    add(name, price) {
      this.#items.push({ name, price })
      return this.#items.length
    }

    total() {
      return this.#items.reduce(
        (sum, item) => sum + item.price,
        0,
      )
    }
  },
)

try {
  // A single worker handles the calls in order.
  const sizes = await Promise.all([
    cart.add('Coffee', 4),
    cart.add('Cake', 6),
    cart.add('Tea', 3),
  ])
  console.log('Cart sizes:', sizes)
  console.log('Total: $' + (await cart.total()))
} finally {
  await cart.dispose()
}
