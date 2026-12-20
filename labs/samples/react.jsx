import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  useThreadMemo,
  useThread,
  useThreadReducer,
  useSharedValue,
  useSharedState,
} from '@threadlyjs/react'

function Orders() {
  const [query, setQuery] = useState('777')
  const report = useThreadMemo(() => {
    let count = 0
    for (let id = 1; id <= 1_000_000; id++) {
      if (String(id).includes(query)) count++
    }
    return count
  }, [query])

  const progress = useSharedValue(0, { mode: 'message' })
  const status = useSharedState(
    { stage: 'Ready' },
    { mode: 'message' },
  )
  const scan = useThread(async () => {
    progress.value = 0
    status.stage = 'Scanning'
    let matches = 0
    for (let id = 1; id <= 1_000_000; id++) {
      if (id % 10 === 0) matches++
      if (id % 50000 === 0) {
        progress.value = id / 10000
        await new Promise((resolve) => setTimeout(resolve, 25))
      }
    }
    status.stage = 'Finished'
    return matches
  })

  const [saved, dispatch] = useThreadReducer(
    (list, term) => [...list, term],
    [],
  )
  return (
    <>
      <h2>One million orders</h2>
      <label>
        Order ID contains{' '}
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <output>
        {report.error
          ? String(report.error)
          : report.pending
            ? 'Filtering…'
            : report.data + ' matches'}
      </output>
      <button onClick={() => dispatch(query)}>
        Save query
      </button>
      <p>Saved by reducer: {saved.join(', ')}</p>
      <button
        disabled={scan.pending}
        onClick={() => scan.run()}
      >
        Start independent scan
      </button>
      <progress max={100} value={progress.value} />
      <output>
        {status.stage} · {progress.value}%{' '}
        {scan.error
          ? String(scan.error)
          : scan.pending
            ? ''
            : scan.data}
      </output>
    </>
  )
}

createRoot(document.getElementById('root')).render(<Orders />)
