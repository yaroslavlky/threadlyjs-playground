import { fixed, thread, shutdown } from '@threadlyjs/core'

// Each task writes its own range of particle positions.
const step = thread((state, from, to, time) => {
  for (let i = from; i < to; i++) {
    const radius = 14 + 158 * Math.sqrt((i + 1) / 512)
    const angle = i * 2.4 + (time * 80) / radius
    state.xy.set(2 * i, 320 + radius * Math.cos(angle))
    state.xy.set(2 * i + 1, 180 + radius * Math.sin(angle))
  }
})

const root = document.getElementById('root')
root.innerHTML = /* HTML */ `
  <h2>Shared particle positions</h2>
  <label>
    Speed
    <input type="range" min="1" max="10" value="4" />
  </label>
  <button>Pause</button>
  <canvas width="640" height="360"></canvas>
  <output></output>
`

const ctx = root.querySelector('canvas').getContext('2d')
const positions = fixed({
  xy: { kind: 'array', length: 1024, element: 'f32' },
})

let time = 0,
  paused = false

const button = root.querySelector('button')

button.onclick = () => {
  paused = !paused
  button.textContent = paused ? 'Resume' : 'Pause'
}

async function draw() {
  if (!paused) {
    time += Number(root.querySelector('input').value) / 160
    // Wait for both halves before drawing the frame.
    await Promise.all([
      step(positions, 0, 256, time),
      step(positions, 256, 512, time),
    ])
    ctx.clearRect(0, 0, 640, 360)
    for (let i = 0; i < 512; i++) {
      ctx.fillStyle = i < 256 ? '#ff955d' : '#82aafd'
      ctx.fillRect(
        positions.xy.get(i * 2),
        positions.xy.get(i * 2 + 1),
        2.5,
        2.5,
      )
    }
    root.querySelector('output').textContent =
      '512 particles · 2 tasks per frame · 1 shared layout'
  }
  requestAnimationFrame(draw)
}

window.addEventListener('pagehide', () => shutdown())
draw()
