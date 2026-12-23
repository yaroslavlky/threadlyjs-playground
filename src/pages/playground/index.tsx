import {
  ArrowUpRight,
  BookOpen,
  Github,
  Menu,
  Play,
  Square,
  PanelLeft,
  ArrowDownUp,
  Download,
  Clock3,
} from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router'
import { examples, type Example } from '../../entities/example'
import { useExecution } from '../../features/execution'
import { Sidebar, type Filter } from '../../widgets/sidebar'
import { ActivityPanel } from '../../widgets/activity'
import { CopyButton } from '../../shared/ui/CopyButton'
import type { Files, Program } from '../../features/execution/model/events'
import { download } from './export'
import { PaneDivider } from './PaneDivider'
import { dependencies } from '../../../package.json'

const CodePanel = lazy(() => import('../../features/editor'))

const controlNames: Record<string, string> = {
  size: 'Workers',
  maxQueue: 'Queue limit',
  jobs: 'Jobs',
  idleMs: 'Idle limit (ms)',
  abortMs: 'Cancel after (ms)',
  megabytes: 'Buffer (MB)',
  calls: 'Calls',
  concurrency: 'Concurrency',
  capacity: 'Capacity',
  amplitude: 'Amplitude',
  chunks: 'Chunks',
  batches: 'Batches',
}
type Navigation = {
  filter: Filter
  setFilter: (value: Filter) => void
  collapsed: boolean
  toggle: () => void
}
function Workspace({
  example,
  params,
  nav,
}: {
  example: Example
  params: URLSearchParams
  nav: Navigation
}) {
  const drawer = useRef<HTMLDialogElement>(null)
  const { entry, files: original } = example
  const shared = params.has('code') || params.has('files')
  const projectKey = 'threadly:files:' + example.id
  const single = Object.keys(original).length === 1
  const key = single ? 'threadly:' + example.id : projectKey
  const [initial] = useState(() => {
    if (example.lab) return original
    try {
      if (shared || !single) {
        const raw = shared ? params.get('files') : localStorage.getItem(key)
        const parsed = raw ? JSON.parse(raw) : {}
        const files = { ...original }
        for (const name of Object.keys(files))
          if (typeof parsed?.[name] === 'string') files[name] = parsed[name]
        if (params.has('code')) files[entry] = params.get('code')!
        return files
      }
      return { [entry]: localStorage.getItem(key) ?? original[entry]! }
    } catch {
      return original
    }
  })
  const [showOutput, setShowOutput] = useState(!!example.lab)
  const [files, setFiles] = useState(initial)
  const [timeout, setTimeoutSeconds] = useState(30)
  const latest = useRef(initial)
  const pristine = JSON.stringify(original)
  const edited = JSON.stringify(files) !== pristine
  const [autoRun] = useState<Program | null>(() =>
    !shared && !example.lab && !edited ? { entry, files: original, timeout } : null,
  )
  const [lastRun, setLastRun] = useState(autoRun?.files ?? null)
  const { run, start, stop, clear } = useExecution(autoRun)
  const running = run.phase === 'running'
  const stale = lastRun !== null && JSON.stringify(files) !== JSON.stringify(lastRun)
  const [ru, setRu] = useState(() => new URLSearchParams(location.search).get('lang') === 'ru')
  const labUrl = import.meta.env.BASE_URL + 'labs/?lab=' + example.id
  const change = useCallback(
    (name: string, value: string) => {
      if (example.lab || latest.current[name] === value) return
      const next = { ...latest.current, [name]: value }
      latest.current = next
      setFiles(next)
      if (shared) return
      try {
        if (JSON.stringify(next) === pristine) localStorage.removeItem(key)
        else localStorage.setItem(key, single ? value : JSON.stringify(next))
      } catch {
        /* Storage is optional. */
      }
    },
    [key, shared, single, pristine, example],
  )
  const runCode = useCallback(() => {
    if (example.lab) return
    if (window.matchMedia('(max-width: 760px)').matches) setShowOutput(true)
    setLastRun(latest.current)
    start({ files: latest.current, entry, timeout })
  }, [start, entry, timeout, example.lab])

  useEffect(() => {
    document.title = example.title + ' · Threadly Playground'
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !drawer.current?.open) {
        event.preventDefault()
        event.stopPropagation()
        if (!running) runCode()
      }
    }
    window.addEventListener('keydown', shortcut, true)
    return () => window.removeEventListener('keydown', shortcut, true)
  }, [example.title, running, runCode])

  function shareUrl() {
    const url = new URL(location.href)
    const query = !edited
      ? ''
      : '?' +
        new URLSearchParams(single ? { code: files[entry]! } : { files: JSON.stringify(files) })
    url.hash = '/' + example.id + query
    return url.href
  }

  const inputs =
    example.id === 'first-worker' &&
    files[entry]!.match(/^const inputs = \[(32, 34, 36|36, 34, 32)\]$/m)
  const sidebarProps = { filter: nav.filter, setFilter: nav.setFilter }
  return (
    <div className={'workspace' + (nav.collapsed ? ' collapsed' : '')}>
      <header className="topbar">
        <button
          className="btn btn-sm btn-square btn-ghost mobile-menu"
          aria-label="Open examples"
          onClick={() => drawer.current?.showModal()}
        >
          <Menu size={20} />
        </button>
        <button
          className="btn btn-sm btn-square btn-ghost nav-toggle"
          onClick={nav.toggle}
          aria-label="Toggle examples"
          title="Toggle examples"
          aria-expanded={!nav.collapsed}
        >
          <PanelLeft size={17} />
        </button>
        <a
          className="wordmark"
          href={'https://yaroslavlky.github.io/threadlyjs/' + (ru ? 'ru/' : '')}
          target="_blank"
          rel="noreferrer"
        >
          <img width="31" height="31" src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
          <strong>Threadly</strong>
        </a>
        <span className="slash">/</span>
        <span className="product">Playground</span>
        <span className="badge badge-sm version">v{dependencies['@threadlyjs/core']}</span>
        <div className="links">
          <div className="doc-link">
            <a
              href={ru ? example.docs.replace('/threadlyjs/', '/threadlyjs/ru/') : example.docs}
              target="_blank"
              rel="noreferrer"
              aria-label="Documentation"
            >
              <BookOpen size={16} />
              <span>{ru ? 'Документация' : 'Docs'}</span>
              <ArrowUpRight size={13} />
            </a>
            <button
              className="doc-lang"
              onClick={() => {
                const url = new URL(location.href)
                if (ru) url.searchParams.delete('lang')
                else url.searchParams.set('lang', 'ru')
                history.replaceState(history.state, '', url)
                setRu(!ru)
              }}
              aria-label="Toggle documentation language"
            >
              {ru ? 'RU' : 'EN'}
            </button>
          </div>
          <a
            href="https://github.com/yaroslavlky/threadlyjs-playground"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
          >
            <Github size={17} />
            <span>GitHub</span>
          </a>
          <CopyButton label="Share code" value={shareUrl} share />
        </div>
      </header>
      <div className="desktop-nav">
        <Sidebar {...sidebarProps} />
      </div>
      <dialog ref={drawer} className="modal drawer-dialog">
        <Sidebar {...sidebarProps} close={() => drawer.current?.close()} />
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Dismiss examples">Close</button>
        </form>
      </dialog>
      <main>
        <div className="example-heading">
          <h1>
            {example.title} {example.experimental && <small>Experimental</small>}
          </h1>
          <p>
            {example.description
              .split('`')
              .map((piece, i) => (i % 2 ? <code key={i}>{piece}</code> : piece))}
          </p>
          {example.lab ? (
            <a
              className="btn run-button btn-primary"
              target="_blank"
              rel="noreferrer"
              href={labUrl}
            >
              {example.isolated ? 'Isolated lab' : 'Open lab'} <ArrowUpRight size={15} />
            </a>
          ) : (
            <button
              className={'btn run-button ' + (running ? 'btn-error' : 'btn-primary')}
              onClick={running ? stop : runCode}
              aria-keyshortcuts="Control+Enter Meta+Enter"
            >
              {running ? (
                <>
                  <Square fill="currentColor" size={13} />
                  Stop
                </>
              ) : (
                <>
                  <Play fill="currentColor" size={15} />
                  Run code<kbd>{navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} ↵</kbd>
                </>
              )}
            </button>
          )}
        </div>
        <div className="experiment">
          {inputs && (
            <button
              className="reverse"
              onClick={() => {
                const reversed = inputs[1]!.split(', ').reverse().join(', ')
                change(entry, files[entry]!.replace(inputs[0], 'const inputs = [' + reversed + ']'))
              }}
            >
              <ArrowDownUp size={14} /> Reverse inputs
            </button>
          )}
          {example.controls?.map(([name, min, max, step = 1]) => {
            const pattern = new RegExp('^const ' + name + ' = ([0-9]+)$', 'm')
            const value = files[entry]!.match(pattern)?.[1]
            return (
              value && (
                <label key={name}>
                  {controlNames[name] ?? name}{' '}
                  <input
                    aria-label={(controlNames[name] ?? name) + ' (' + name + ')'}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    onChange={(event) =>
                      change(
                        entry,
                        files[entry]!.replace(
                          pattern,
                          'const ' + name + ' = ' + event.target.value,
                        ),
                      )
                    }
                  />
                  <b>{value}</b>
                </label>
              )
            )
          })}
          {example.lab ? (
            <span>Live preview · Export to edit locally</span>
          ) : (
            <label className="timeout">
              <Clock3 size={14} /> Timeout{' '}
              <select value={timeout} onChange={(e) => setTimeoutSeconds(Number(e.target.value))}>
                {[5, 15, 30, 60].map((n) => (
                  <option key={n} value={n}>
                    {n}s
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="export-button" onClick={() => download(example, files)}>
            <Download size={14} />
            Export Vite .zip
          </button>
        </div>
        <div className="pane-switch" role="group" aria-label="Workspace view">
          <button aria-pressed={!showOutput} onClick={() => setShowOutput(false)}>
            Source
          </button>
          <button aria-pressed={showOutput} onClick={() => setShowOutput(true)}>
            {example.lab ? 'Preview' : 'Results'}
          </button>
        </div>
        <div className="panes" data-output={showOutput}>
          <Suspense
            fallback={
              <div className="editor-loading">
                <span className="loading loading-spinner" />
                Loading editor…
              </div>
            }
          >
            <CodePanel
              files={files}
              entry={entry}
              edited={edited}
              run={run}
              readOnly={!!example.lab}
              stale={stale}
              onChange={change}
              onReset={() => {
                for (const [name, value] of Object.entries(original)) change(name, value)
                runCode()
              }}
            />
          </Suspense>
          <PaneDivider />
          {example.lab ? (
            <iframe className="lab" src={labUrl} title={example.title} />
          ) : (
            <ActivityPanel run={run} clear={clear} stale={stale} />
          )}
        </div>
      </main>
    </div>
  )
}

export function Playground() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState<Filter>('All')
  const [collapsed, setCollapsed] = useState(false)
  const nav = { filter, setFilter, collapsed, toggle: () => setCollapsed(!collapsed) }
  const example = examples.find((item) => item.id === id)

  if (!example) return <Navigate to="/first-worker" replace />
  return <Workspace nav={nav} key={id + ':' + location.hash} example={example} params={params} />
}
