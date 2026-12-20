import { thread, parallel, pool } from '@threadlyjs/core'

// Each call draws a strip 16 pixels high.
const tile = thread((y0, width, limit) => {
  const data = new Uint8ClampedArray(width * 16 * 4)
  for (let i = 0; i < width * 16; i++) {
    const x = ((i % width) / width) * 3.2 - 2.2
    const y = ((((i / width) | 0) + y0) / width) * 3.2 - 0.96
    let a = 0,
      b = 0,
      k = 0
    while (a * a + b * b <= 4 && k < limit) {
      const temp = a * a - b * b + x
      b = 2 * a * b + y
      a = temp
      k++
    }
    const t =
      k === limit ? 0 : Math.min(1, Math.sqrt(k / limit) * 1.6)
    data[i * 4] = 180 * t * t
    data[i * 4 + 1] = 245 * t
    data[i * 4 + 2] = 240 * Math.sin(t * 2.7)
    data[i * 4 + 3] = 255
  }
  return data
})

const root = document.getElementById('root')
root.innerHTML = /* HTML */ `
  <h2>Mandelbrot tiles</h2>
  <label>
    Workers
    <input type="number" min="1" max="4" value="3" />
  </label>
  <label>
    Iterations
    <input type="range" min="30" max="400" value="120" />
  </label>
  <label>
    Resolution
    <select>
      <option>480</option>
      <option>960</option>
    </select>
  </label>
  <button>Render</button>
  <canvas></canvas>
  <output></output>
`

const button = root.querySelector('button')

async function run() {
  const canvas = root.querySelector('canvas')
  const width = Number(root.querySelector('select').value)
  canvas.width = width
  canvas.height = width * 0.6
  const [size, limit] = Array.from(
    root.querySelectorAll('input'),
    (input) => Number(input.value),
  )
  const concurrency = Math.min(4, Math.max(1, Math.floor(size)))
  const workers = pool({ size: concurrency })
  const output = root.querySelector('output')
  button.disabled = true
  let done = 0
  const start = performance.now()
  try {
    await parallel(
      Array.from(
        { length: canvas.height / 16 },
        (_, i) => i * 16,
      ),
      async (y) => {
        const data = await workers.run(tile, [y, width, limit])
        canvas
          .getContext('2d')
          .putImageData(new ImageData(data, width), 0, y)
        output.textContent =
          ++done +
          ' tiles · ' +
          workers.stats().workers +
          ' workers · ' +
          Math.round(performance.now() - start) +
          ' ms'
      },
      { concurrency },
    )
  } finally {
    await workers.close()
    button.disabled = false
  }
}

button.onclick = run
run()
