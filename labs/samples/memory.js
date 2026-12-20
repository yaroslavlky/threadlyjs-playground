import {
  thread,
  shared,
  atomic,
  watch,
  mutex,
  shutdown,
  capabilities,
} from '@threadlyjs/core'

// Pause between reads and writes to expose lost updates.
const count = thread(async (state, lock, record, n) => {
  for (let i = 0; i < n; i++) {
    const before = state.unsafe
    if (i % 20 === 0)
      await new Promise((resolve) => setTimeout(resolve, 1))
    state.unsafe = before + 1
    atomic.add(state, 'safe', 1)
  }
  const release = await lock.lock()
  try {
    record.update((draft) => {
      draft.batches++
      draft.total += n
    })
  } finally {
    release()
  }
})

const root = document.getElementById('root')
root.innerHTML = /* HTML */ `
  <h2>Concurrent counters</h2>
  <label>
    Increments per task
    <input
      type="range"
      min="100"
      max="2000"
      step="100"
      value="500"
    />
  </label>
  <button>Run two tasks</button>
  <progress value="0"></progress>
  <output></output>
`

const button = root.querySelector('button')
const output = root.querySelector('output')
const progress = root.querySelector('progress')

async function run() {
  button.disabled = true
  const n = Number(root.querySelector('input').value)
  const state = shared({ unsafe: 0, safe: 0 })
  const lock = mutex()
  const record = shared.json({ batches: 0, total: 0 })
  progress.max = 2 * n
  let notifications = 0
  function render() {
    progress.value = state.safe
    output.textContent =
      'Expected: ' +
      2 * n +
      '\nRead + write: ' +
      state.unsafe +
      '\nAtomic: ' +
      state.safe +
      '\nCoalesced notifications: ' +
      notifications
  }
  const stop = watch(state, () => {
    notifications++
    render()
  })
  const stopJson = record.watch(() => {
    notifications++
  })
  try {
    render()
    await Promise.all([
      count(state, lock, record, n),
      count(state, lock, record, n),
    ])
    render()
    const previous = atomic.sub(state, 'safe', 1)
    const reduced = atomic.exchange(state, 'safe', previous)
    const snapshot = record.read()
    record.write({ ...snapshot, complete: true })
    output.textContent +=
      '\nLocked JSON: ' +
      JSON.stringify(record.read()) +
      '\nsub / exchange returned: ' +
      previous +
      ' / ' +
      reduced +
      '\nParallelism hint: ' +
      capabilities().parallelism
  } finally {
    stop()
    stopJson()
    await shutdown()
    button.disabled = false
  }
}

button.onclick = run
run()
