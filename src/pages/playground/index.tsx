import { ArrowUpRight, BookOpen, Github, Menu, Play, Square } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router'
import { examples, type Example } from '../../entities/example'
import { useExecution } from '../../features/execution'
import { Sidebar } from '../../widgets/sidebar'
import { ActivityPanel } from '../../widgets/activity'
import { CopyButton } from '../../shared/ui/CopyButton'
import { dependencies } from '../../../package.json'

const CodePanel = lazy(() => import('../../features/editor'))

function Workspace({ example, shared }: { example: Example; shared: string | null }) {
  const drawer = useRef<HTMLDialogElement>(null)
  const key = 'threadly:' + example.id
  const [initial] = useState(() => {
    if (shared !== null) return shared
    try {
      return localStorage.getItem(key) ?? example.code
    } catch {
      return example.code
    }
  })
  const [code, setCode] = useState(initial)
  // Ctrl+Enter can arrive before React renders the last Monaco edit.
  const latest = useRef(initial)
  // Only trusted, bundled examples may run automatically.
  const autoRun = shared === null && initial === example.code ? initial : null
  const [lastRun, setLastRun] = useState(autoRun)
  const { run, start, stop, clear } = useExecution(autoRun)
  const running = run.phase === 'running'

  const change = useCallback(
    (value: string) => {
      latest.current = value
      setCode(value)
      if (shared !== null) return
      try {
        if (value === example.code) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      } catch {
        /* The editor also works when local storage is unavailable. */
      }
    },
    [key, shared, example.code],
  )

  const runCode = useCallback(() => {
    setLastRun(latest.current)
    start(latest.current)
  }, [start])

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
    const query = code === example.code ? '' : '?' + new URLSearchParams({ code })
    url.hash = '/' + example.id + query
    return url.href
  }

  return (
    <div className="workspace">
      <header className="topbar">
        <button
          className="btn btn-sm btn-square btn-ghost mobile-menu"
          aria-label="Open examples"
          onClick={() => drawer.current?.showModal()}
        >
          <Menu size={20} />
        </button>
        <img width="31" height="31" src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
        <strong>Threadly</strong>
        <span className="slash">/</span>
        <span className="product">Playground</span>
        <span className="badge badge-sm version">v{dependencies['@threadlyjs/core']}</span>
        <div className="links">
          <a href={example.docs} target="_blank" rel="noreferrer" aria-label="Documentation">
            <BookOpen size={16} />
            <span>Docs</span>
            <ArrowUpRight size={13} />
          </a>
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
        <Sidebar />
      </div>
      <dialog ref={drawer} className="modal drawer-dialog">
        <Sidebar close={() => drawer.current?.close()} />
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Dismiss examples">Close</button>
        </form>
      </dialog>
      <main>
        <div className="example-heading">
          <h1>{example.title}</h1>
          <p>{example.description}</p>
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
        </div>
        <div className="panes">
          <Suspense
            fallback={
              <div className="editor-loading">
                <span className="loading loading-spinner" />
                Loading editor…
              </div>
            }
          >
            <CodePanel
              code={code}
              edited={code !== example.code}
              onChange={change}
              generated={run.generated}
              errorLine={code === lastRun ? run.line : undefined}
              onReset={() => {
                change(example.code)
                setLastRun(example.code)
                start(example.code)
              }}
            />
          </Suspense>
          <ActivityPanel run={run} clear={clear} stale={lastRun !== null && lastRun !== code} />
        </div>
      </main>
    </div>
  )
}

export function Playground() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const example = examples.find((item) => item.id === id)
  const shared = params.get('code')
  if (!example) return <Navigate to="/first-worker" replace />
  return <Workspace key={id + ':' + location.hash} example={example} shared={shared} />
}
