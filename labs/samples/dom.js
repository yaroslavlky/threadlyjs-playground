import { thread } from '@threadlyjs/core'

const analyze = thread(() => {
  // Read the field once. The rest runs entirely in the worker.
  const text = document.querySelector('#article').value
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? []
  const unique = new Set(
    words.map((word) => word.toLowerCase()),
  )
  return { count: words.length, unique: unique.size }
})

const root = document.getElementById('root')
root.innerHTML = /* HTML */ `
  <h2>Read a form from a worker</h2>
  <label for="article">Text to analyze</label>
  <textarea id="article" rows="5">
One worker reads the page. Another worker processes an image.</textarea>
  <button>Analyze text</button>
  <output></output>
`

const button = root.querySelector('button')
const result = root.querySelector('output')
async function run() {
  button.disabled = true
  try {
    const { count, unique } = await analyze()
    result.textContent = `${count} words · ${unique} unique`
  } finally {
    button.disabled = false
  }
}

button.onclick = run
await run()
