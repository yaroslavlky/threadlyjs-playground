import { parallel, pool, thread } from '@threadlyjs/core'

const workers = pool({ size: 3 })

const histogram = thread((pixels) => {
  const bins = new Uint32Array(8)
  for (const pixel of pixels) bins[pixel >> 5]++
  return bins
})

// Generate six tiles of grayscale pixels.
const amplitude = 125
const tiles = Array.from({ length: 6 }, (_, index) =>
  Uint8Array.from({ length: 65536 }, (_, i) =>
    Math.round(127 + amplitude * Math.sin(i / 500 + index)),
  ),
)

try {
  const parts = await parallel(tiles, (tile) =>
    workers.run(histogram, [tile], { transfer: [tile.buffer] }),
  )
  const totals = new Uint32Array(8)
  for (const part of parts) {
    part.forEach((count, i) => (totals[i] += count))
  }
  console.log(
    'Pixels:',
    totals.reduce((a, b) => a + b),
  )
  totals.forEach((count, i) => {
    const bar = '█'.repeat(Math.round(count / 5000))
    console.log(String(i * 32).padStart(3), bar, count)
  })
} finally {
  await workers.close()
}
