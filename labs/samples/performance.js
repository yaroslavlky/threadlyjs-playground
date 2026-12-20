import { thread, shutdown } from '@threadlyjs/core'
import { summarize } from '../orders.js'

// Run the same search in a worker and on the main thread.
const filter = thread((query) => summarize(query))

const root = document.getElementById('root')
root.innerHTML = /* HTML */ `
  <h2>Main thread vs workers</h2>
  <p>Watch the bar as each search checks a million IDs.</p>
  <progress max="100"></progress>
  <button>Compare modes</button>
  <output></output>
`

const frame = () =>
  new Promise((resolve) => requestAnimationFrame(resolve))
let previous = 0,
  gap = 0

function animate(now) {
  root.querySelector('progress').value = (now / 20) % 100
  gap = Math.max(gap, now - previous)
  previous = now
  requestAnimationFrame(animate)
}

requestAnimationFrame(animate)

const button = root.querySelector('button')

button.onclick = async () => {
  button.disabled = true
  const output = root.querySelector('output')
  output.textContent = 'Time to result / longest frame gap\n'
  let worker
  function native(query) {
    worker ??= new Worker(
      new URL('../native.js', import.meta.url),
      { type: 'module' },
    )
    return new Promise((resolve, reject) => {
      worker.onmessage = (event) => resolve(event.data)
      worker.onerror = () =>
        reject(Error('Native worker failed'))
      worker.postMessage(query)
    })
  }
  try {
    for (const [name, fn] of Object.entries({
      'Main thread': summarize,
      'Web Worker': native,
      Threadly: filter,
    })) {
      for (const pass of ['cold', 'warm']) {
        await frame()
        gap = 0
        const start = performance.now()
        const result = await fn('777')
        const duration = performance.now() - start
        await frame()
        if (result !== 3700) throw Error('Wrong order count')
        output.textContent +=
          name +
          ' ' +
          pass +
          ' · ' +
          result +
          ' matches · ' +
          duration.toFixed(1) +
          ' / ' +
          gap.toFixed(1) +
          ' ms\n'
      }
    }
  } finally {
    worker?.terminate()
    await shutdown()
    button.disabled = false
  }
}
