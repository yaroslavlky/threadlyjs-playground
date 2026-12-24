import {
  atomic,
  fixed,
  shared,
  shutdown,
  thread,
  watch,
} from '@threadlyjs/core'

const count = thread((counters, steps) => {
  for (let i = 0; i < steps; i++) {
    // The other worker can write between this read and the assignment.
    counters.plain = counters.plain + 1
    atomic.add(counters, 'safe', 1)
  }
})

const saveRun = thread(
  async ({ history, expected, actual }) => {
    await shared.transaction(history, (draft) => {
      draft.runs.push({ expected, actual })
      draft.summary.total += expected
      draft.summary.lost += expected - actual
    })
    return history.runs
  },
)

const root = document.getElementById('root')
root.innerHTML = /* HTML */ `
  <h2>Shared memory</h2>
  <p>
    Two workers increment the same counters. Run again to add a
    result to the shared history.
  </p>
  <div class="controls">
    <label>
      Steps per worker
      <input
        type="range"
        min="500"
        max="50000"
        step="500"
        value="500"
      />
      <output>500</output>
    </label>
    <button>Run again</button>
  </div>
  <pre aria-live="polite"></pre>
`
const button = root.querySelector('button')
const output = root.querySelector('pre')
const slider = root.querySelector('input')
slider.oninput = () => {
  root.querySelector('output').value = slider.value
}

const history = shared({
  runs: [],
  summary: { total: 0, lost: 0 },
})

async function run() {
  button.disabled = true
  const steps = Number(slider.value)
  const counters = fixed({ plain: 'i32', safe: 'i32' })
  const stop = watch(counters, () => {
    output.textContent =
      'Counting… ' + counters.safe + ' / ' + steps * 2
  })
  try {
    await Promise.all([
      count(counters, steps),
      count(counters, steps),
    ])
    stop()
    const runs = await saveRun({
      history,
      expected: counters.safe,
      actual: counters.plain,
    })
    const snapshot = shared.snapshot(history)
    output.textContent = [
      'Atomic: ' + counters.safe,
      'Read + write: ' + counters.plain,
      'Lost updates: ' + (counters.safe - counters.plain),
      '',
      'Same node: ' + (runs === history.runs),
      'Shared history · ' +
        snapshot.runs.length +
        (snapshot.runs.length === 1 ? ' run' : ' runs'),
      ...snapshot.runs
        .slice(-5)
        .map(
          (run) =>
            run.actual + ' / ' + run.expected + ' increments',
        ),
      'Total lost: ' +
        snapshot.summary.lost +
        ' / ' +
        snapshot.summary.total,
    ].join('\n')
  } catch (error) {
    output.textContent = error.message
  } finally {
    stop()
    await shutdown()
    button.disabled = false
  }
}

// Keep the history alive across runs and back/forward cache restores.
window.addEventListener('pagehide', async (event) => {
  if (event.persisted) return
  await shutdown()
  await shared.close(history)
})

button.onclick = run
run()
