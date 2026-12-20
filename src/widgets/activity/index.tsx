import { Activity, Check, ChevronRight, Terminal, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Run } from '../../features/execution'
import { CopyButton } from '../../shared/ui/CopyButton'

const phases = {
  idle: 'Ready',
  running: 'Running',
  stopped: 'Stopped',
  failed: 'Failed',
  done: 'Completed',
}

export function milliseconds(value: number) {
  return value >= 1000 ? (value / 1000).toFixed(2) + ' s' : value.toFixed(1) + ' ms'
}

function Timeline({ run }: { run: Run }) {
  const [selection, setSelection] = useState(1)
  const grouped = new Map<number, Run['trace']>()
  for (const e of run.trace) {
    const list = grouped.get(e.id) ?? []
    list.push(e)
    grouped.set(e.id, list)
  }
  const extent = Math.max(1, run.duration, run.trace.at(-1)?.at ?? 0)
  const rows = Array.from(grouped, ([id, events]) => {
    const find = (stage: string) => events.find((e) => e.stage === stage)
    const start = events[0]!.at
    const dispatch = find('dispatch')
    const finish = find('result') ?? find('error') ?? find('lost')
    const status = find('timeout') ?? find('cancel') ?? find('full') ?? finish
    const end = finish?.at ?? status?.at ?? extent
    const assigned = find('assign')?.at ?? end
    const sent = dispatch?.at ?? end
    const state =
      status?.stage ??
      (run.phase === 'running'
        ? dispatch
          ? 'running'
          : find('assign')
            ? 'starting'
            : 'queued'
        : 'incomplete')
    return { id, start, assigned, sent, end, state, dispatch, finish, bytes: events[0]!.bytes }
  })
  const selected = rows.find((r) => r.id === selection) ?? rows[0]
  const pct = (n: number) => (100 * n) / extent + '%'
  return (
    <div className="trace-view">
      <div className="worker-list">
        {run.workers.map((w) => {
          const busy = rows.some((r) => r.dispatch?.worker === w.id && !r.finish)
          return (
            <span key={w.id} className="worker-node">
              W{w.id} ·{' '}
              {w.state === 'ready'
                ? run.phase !== 'running'
                  ? 'closed'
                  : busy
                    ? 'busy'
                    : 'idle'
                : w.state}{' '}
              {w.ready !== undefined && <small>startup {milliseconds(w.ready - w.created)}</small>}
            </span>
          )
        })}
      </div>
      <div className="legend">
        <span>Queue</span>
        <span>Setup</span>
        <span>RPC</span>
        <b>{milliseconds(extent)}</b>
      </div>
      {selected && (
        <div className="detail" aria-live="polite">
          <strong>
            #{selected.id} {selected.dispatch?.label} ·{' '}
            {selected.state === 'full' ? 'QUEUE_FULL' : selected.state}
          </strong>
          {selected.state !== 'full' && (
            <>
              {' '}
              · Queue {milliseconds(selected.assigned - selected.start)}
              {selected.finish && selected.dispatch && (
                <> · RPC {milliseconds(selected.end - selected.sent)}</>
              )}
              {selected.finish?.handler !== undefined && (
                <> · Worker {milliseconds(selected.finish.handler)}</>
              )}
              {selected.bytes ? (
                <> · {selected.bytes.toLocaleString('en-US')} B transferred</>
              ) : null}
            </>
          )}
        </div>
      )}
      {rows.map((r) => (
        <button
          key={r.id}
          className="trace-row"
          aria-pressed={selected?.id === r.id}
          data-state={r.state}
          onClick={() => setSelection(r.id)}
        >
          <span>
            #{r.id} {r.dispatch ? 'W' + r.dispatch.worker : '—'}
          </span>
          <span className="track">
            {r.assigned > r.start && (
              <i style={{ left: pct(r.start), width: pct(r.assigned - r.start) }} />
            )}
            {r.sent > r.assigned && (
              <i
                className="setup"
                style={{ left: pct(r.assigned), width: pct(r.sent - r.assigned) }}
              />
            )}
            <i
              className={'rpc ' + r.state}
              style={{ left: pct(r.sent), width: pct(r.end - r.sent) }}
            />
          </span>
          <span>{r.state === 'full' ? 'Rejected' : r.state}</span>
        </button>
      ))}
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
  const tasks = run.trace.filter((e) => e.stage === 'dispatch').length
  return (
    <aside className="results" aria-label="Results">
      <section className="activity-panel">
        <div className="panel-bar">
          <h2>
            <Activity size={17} />
            Execution timeline
          </h2>
          <span className={'phase ' + (stale ? 'idle' : run.phase)} role="status">
            {run.phase === 'done' && !stale ? <Check size={14} /> : <i />}
            {stale ? 'Code changed' : phases[run.phase]}
          </span>
        </div>
        <div className="graph">
          {run.workers.length || run.trace.length ? (
            <Timeline run={run} />
          ) : (
            <span className="hint">
              {run.phase === 'running' ? 'Starting workers…' : 'No worker activity'}
            </span>
          )}
        </div>
        <dl className="metrics">
          <div>
            <dt>Created</dt>
            <dd>{run.workers.length}</dd>
          </div>
          <div>
            <dt>RPC calls</dt>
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
