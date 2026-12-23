import { thread, pool, parallel } from '@threadlyjs/core'

// Each worker adjusts one tile and counts its brightness levels.
const filter = thread((pixels, exposure) => {
  const bins = new Uint32Array(256)
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue
    for (let j = 0; j < 3; j++) pixels[i + j] += exposure
    bins[
      Math.round(
        0.2126 * pixels[i] +
          0.7152 * pixels[i + 1] +
          0.0722 * pixels[i + 2],
      )
    ]++
  }
  return { pixels, bins }
})

const root = document.getElementById('root')
root.innerHTML = /* HTML */ `
  <h2>Image processing</h2>
  <input
    aria-label="Local image"
    type="file"
    accept="image/*"
  />
  <label>
    Exposure
    <input type="range" min="-100" max="100" value="10" />
  </label>
  <canvas width="480" height="288"></canvas>
  <canvas width="512" height="100"></canvas>
  <output></output>
`

const [preview, chart] = root.querySelectorAll('canvas')

const ctx = preview.getContext('2d')
const plot = chart.getContext('2d')
const ramp = ctx.createLinearGradient(0, 0, 420, 288)
ramp.addColorStop(0, '#372443')
ramp.addColorStop(0.6, '#c75343')
ramp.addColorStop(1, '#ffd590')
ctx.fillStyle = ramp
ctx.fillRect(0, 0, 480, 288)
ctx.fillStyle = '#ffdda3'
ctx.beginPath()
ctx.arc(315, 120, 55, 0, 2 * Math.PI)
ctx.fill()
for (const [layer, color] of [
  '#a64240',
  '#672d40',
  '#30213a',
].entries()) {
  ctx.fillStyle = color
  for (let x = 0; x < 480; x++) {
    const y =
      172 +
      layer * 40 +
      Math.sin(x / 60 + layer * 2) * 32 +
      Math.sin(x / 13) * 4
    ctx.fillRect(x, Math.floor(y), 1, 288)
  }
}
let original = ctx.getImageData(0, 0, 480, 288)

let active

async function render(file) {
  active?.abort()
  const controller = (active = new AbortController())
  const signal = controller.signal
  const workers = pool({ size: 3 })
  const exposure = Number(
    root.querySelector('[type=range]').value,
  )
  try {
    if (file) {
      const bitmap = await createImageBitmap(file)
      try {
        signal.throwIfAborted()
        ctx.clearRect(0, 0, 480, 288)
        const scale = Math.min(
          480 / bitmap.width,
          288 / bitmap.height,
        )
        ctx.drawImage(
          bitmap,
          0,
          0,
          bitmap.width * scale,
          bitmap.height * scale,
        )
        original = ctx.getImageData(0, 0, 480, 288)
      } finally {
        bitmap.close()
      }
    }
    const totals = new Uint32Array(256)
    await parallel(
      [0, 1, 2, 3, 4, 5],
      async (index) => {
        const stride = 480 * 48 * 4
        const bytes = original.data.slice(
          index * stride,
          (index + 1) * stride,
        )
        const { pixels, bins } = await workers.run(
          filter,
          [bytes, exposure],
          {
            signal,
            transfer: [bytes.buffer],
          },
        )
        signal.throwIfAborted()
        ctx.putImageData(
          new ImageData(pixels, 480),
          0,
          index * 48,
        )
        bins.forEach((value, i) => (totals[i] += value))
      },
      { signal },
    )
    signal.throwIfAborted()
    plot.clearRect(0, 0, 512, 100)
    plot.fillStyle = '#ff955d'
    const max = Math.max(1, ...totals)
    totals.forEach((n, i) =>
      plot.fillRect(i * 2, 100, 2, (-n * 100) / max),
    )
    root.querySelector('output').textContent =
      totals.reduce((a, b) => a + b, 0) +
      ' visible pixels · 6 transferred tiles · exposure ' +
      exposure
  } catch (error) {
    if (!signal.aborted) throw error
  } finally {
    await workers.close()
  }
}
root.querySelector('[type=file]').onchange = (event) =>
  render(event.target.files[0])
root.querySelector('[type=range]').onchange = () => render()
render()
