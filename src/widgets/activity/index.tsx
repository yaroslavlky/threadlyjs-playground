import { Activity, Check, ChevronRight, Cpu, Monitor, Terminal, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { Run, WorkerTrace } from '../../features/execution'
import { CopyButton } from '../../shared/ui/CopyButton'

const phases = {
  idle: 'Ready',
  running: 'Running',
  stopped: 'Stopped',
  failed: 'Failed',
  done: 'Completed',
}

function milliseconds(value: number) {
  return value >= 1000 ? (value / 1000).toFixed(2) + ' s' : value.toFixed(1) + ' ms'
}

function Graph({ workers, running }: { workers: WorkerTrace[]; running: boolean }) {
  const height = workers.length * 64
  return (
    <div className="network" style={{ height }}>
      <div
        className="host-node"
        title="The caller runs in an isolated worker to keep the editor responsive"
      >
        <Monitor size={17} />
        main.js
      </div>
      <svg
        className="connections"
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {workers.map((worker, i) => (
          <path
            key={worker.id}
            className={worker.active && running ? 'flow' : ''}
            d={`M0 ${height / 2} C54 ${height / 2}, 46 ${32 + 64 * i}, 100 ${32 + 64 * i}`}
          />
        ))}
      </svg>
      <div className="worker-list">
        {workers.map((w) => (
          <div
            key={w.id}
            className="worker-node"
            title={w.tasks + ' dispatched · ' + milliseconds(w.duration) + ' in completed calls'}
          >
            <Cpu size={16} /> <span>Worker {w.id}</span>
            {running && w.active ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <small>{w.duration ? milliseconds(w.duration) : '—'}</small>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export function ActivityPanel({
  run,
  clear,
  stale,
}: {
  run: Run
  clear: () => void
  stale: boolean
}) {
  const logs = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (logs.current) logs.current.scrollTop = logs.current.scrollHeight
  }, [run.logs])
  const tasks = run.workers.reduce((sum, worker) => sum + worker.tasks, 0)
  return (
    <aside className="results" aria-label="Results">
      <section className="activity-panel">
        <div className="panel-bar">
          <h2>
            <Activity size={17} />
            Worker activity
          </h2>
          <span className={'phase ' + (stale ? 'idle' : run.phase)} role="status">
            {run.phase === 'done' && !stale ? <Check size={14} /> : <i />}
            {stale ? 'Code changed' : phases[run.phase]}
          </span>
        </div>
        <div className="graph">
          {run.workers.length ? (
            <Graph workers={run.workers} running={run.phase === 'running'} />
          ) : (
            <span className="hint">
              {run.phase === 'running' ? 'Starting workers…' : 'No worker activity'}
            </span>
          )}
        </div>
        <dl className="metrics">
          <div>
            <dt>Workers</dt>
            <dd>{run.workers.length}</dd>
          </div>
          <div>
            <dt>Tasks</dt>
            <dd>{tasks}</dd>
          </div>
          <div title="Elapsed time from starting main.js until it resolves">
            <dt>Run time</dt>
            <dd>{run.phase === 'done' ? milliseconds(run.duration) : '—'}</dd>
          </div>
        </dl>
      </section>
      <section className="console-panel">
        <div className="panel-bar">
          <h2>
            <Terminal size={17} />
            Console
          </h2>
          <div className="tools">
            <CopyButton
              label="Copy output"
              value={() => run.logs.map((log) => log.text).join('\n')}
            />
            <button
              className="btn btn-square btn-ghost btn-sm"
              aria-label="Clear console"
              title="Clear console"
              onClick={clear}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
        <div role="log" className="logs" ref={logs} tabIndex={0}>
          {run.logs.map((log, index) => (
            <div className={'log-row ' + log.level} key={index}>
              <ChevronRight size={15} />
              <pre>
                {log.worker && <small>W{log.worker} </small>}
                {log.text}
              </pre>
            </div>
          ))}
          {!run.logs.length && (
            <span className="hint">
              {run.phase === 'running' ? 'Waiting for output…' : 'Console output appears here.'}
            </span>
          )}
        </div>
      </section>
    </aside>
  )
}
