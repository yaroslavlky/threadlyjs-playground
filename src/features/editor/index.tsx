import { useEffect, useRef, useState } from 'react'
import { AlignLeft, LockKeyhole, RotateCcw, WrapText } from 'lucide-react'
import { CopyButton } from '../../shared/ui/CopyButton'
import { openEditor } from './monaco'
import type { Files } from '../execution/model/events'
import type { Run } from '../execution'

type Props = {
  files: Files
  entry: string
  run: Run
  edited: boolean
  onChange: (name: string, value: string) => void
  onReset: () => void
  readOnly: boolean
  stale: boolean
}
export default function CodePanel({
  files,
  entry,
  run,
  edited,
  onChange,
  onReset,
  readOnly,
  stale,
}: Props) {
  const [selected, select] = useState(entry)
  const generated: Files = {}
  if (run.host) generated['host.js'] = run.host
  if (run.generated) generated['worker.js'] = run.generated
  const all = { ...files, ...generated }
  const name = Object.hasOwn(all, selected) ? selected : entry
  const readonly = readOnly || Object.hasOwn(generated, name)
  const raw = all[name]!
  const [preview, setPreview] = useState<{ raw: string; formatted: string }>()
  const compiled = Object.hasOwn(generated, name)
  const text = compiled && preview?.raw === raw ? preview.formatted : raw
  const [wrap, setWrap] = useState(true)
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!compiled) return
    let cancelled = false
    // Keep compiler output intact for execution. Show the original if parsing fails.
    import('./format')
      .then(({ formatSource }) => formatSource(name, raw))
      .then(({ formatted }) => {
        if (!cancelled) setPreview({ raw, formatted })
      })
      .catch(() => {
        /* The raw output is already visible. */
      })
    return () => {
      cancelled = true
    }
  }, [compiled, name, raw])
  useEffect(() => setFeedback(''), [name, raw])
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(''), 4000)
    return () => clearTimeout(timer)
  }, [feedback])

  const container = useRef<HTMLDivElement>(null)
  const active = useRef<ReturnType<typeof openEditor> | null>(null)
  const [position, setPosition] = useState({ lineNumber: 1, column: 1 })
  useEffect(() => {
    const editor = openEditor(container.current!, files, entry)
    active.current = editor
    editor.instance.onDidChangeCursorPosition((event) => setPosition(event.position))
    if (!readOnly)
      for (const file of Object.keys(files)) {
        const model = editor.get(file)
        model.onDidChangeContent(() => onChange(file, model.getValue()))
      }
    return () => {
      active.current = null
      editor.dispose()
    }
  }, [onChange, readOnly, entry])
  useEffect(() => {
    const { instance, get } = active.current!
    for (const [file, code] of Object.entries(files)) {
      const model = get(file)
      if (model.getValue() !== code) model.setValue(code)
    }
    const model = get(name)
    if (model.getValue() !== text) model.setValue(text)
    if (instance.getModel() !== model) instance.setModel(model)
    instance.updateOptions({
      readOnly: readonly,
      ariaLabel: readonly ? 'Read-only source' : 'JavaScript editor',
    })
    setPosition(instance.getPosition()!)
  }, [text, name, readonly, files])
  useEffect(() => {
    if (!stale && run.line) select(run.file && Object.hasOwn(files, run.file) ? run.file : entry)
  }, [run.line, run.file, stale, entry, files])
  useEffect(() => {
    if (!run.line || stale || readonly || name !== (run.file ?? entry)) return
    const instance = active.current!.instance
    instance.revealLineInCenter(run.line)
    instance.setPosition({ lineNumber: run.line, column: (run.column ?? 0) + 1 })
  }, [name, run.line, run.column, run.file, readonly, stale, entry])
  async function formatFile() {
    const instance = active.current?.instance
    const model = instance?.getModel()
    if (!instance || !model || readonly || busy) return
    const version = model.getVersionId()
    const current = () =>
      active.current?.instance === instance &&
      instance.getModel() === model &&
      model.getVersionId() === version
    const source = model.getValue()
    const offset = model.getOffsetAt(instance.getPosition()!)
    setBusy(true)
    try {
      const { formatSource } = await import('./format')
      const { formatted, cursorOffset } = await formatSource(name, source, offset)
      if (!current()) return
      if (formatted !== source) {
        instance.pushUndoStop()
        instance.executeEdits('prettier', [{ range: model.getFullModelRange(), text: formatted }])
        instance.pushUndoStop()
        instance.setPosition(model.getPositionAt(cursorOffset))
      } else setFeedback('Already formatted')
      instance.focus()
    } catch (error) {
      if (current()) {
        const line = (error as { loc?: { start?: { line: number } } }).loc?.start?.line
        setFeedback(line ? 'Check syntax on line ' + line : 'Could not format this file')
      }
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="code-panel" aria-label="Code">
      <div className="panel-bar files">
        <div className="file-list">
          {Object.keys(all).map((file) => (
            <button
              key={file}
              className="file"
              aria-label={file.split('/').pop()}
              aria-pressed={name === file}
              onClick={() => select(file)}
            >
              {Object.hasOwn(generated, file) ? (
                <LockKeyhole size={12} />
              ) : (
                <span className={'js-icon' + (file.endsWith('.ts') ? ' ts-icon' : '')}>
                  {file.endsWith('.ts') ? 'TS' : 'JS'}
                </span>
              )}
              {file.split('/').pop()}
              {file === entry && edited && <span className="edit-dot" title="Modified" />}
            </button>
          ))}
        </div>
        <div className="tools">
          {!readonly && (
            <button
              className="btn btn-ghost btn-sm format-button"
              aria-label="Format code"
              aria-keyshortcuts="Alt+Shift+F"
              title="Format code (Shift + Alt + F)"
              disabled={busy}
              onClick={formatFile}
            >
              <AlignLeft size={16} /> <span>Format</span>
            </button>
          )}
          <button
            className="btn btn-ghost btn-sm btn-square"
            aria-label="Wrap lines"
            title="Wrap lines"
            aria-pressed={wrap}
            onClick={() => {
              active.current?.instance.updateOptions({ wordWrap: wrap ? 'off' : 'on' })
              setWrap(!wrap)
            }}
          >
            <WrapText size={15} />
          </button>
          {!readOnly && (
            <button
              className="btn btn-ghost btn-sm btn-square"
              title="Reset example"
              aria-label="Reset example"
              disabled={!edited}
              onClick={() => {
                select(entry)
                onReset()
              }}
            >
              <RotateCcw size={15} />
            </button>
          )}
          <CopyButton label="Copy code" value={() => text} />
        </div>
      </div>
      <div
        ref={container}
        className="editor-surface"
        onKeyDownCapture={(event) => {
          if (!readonly && event.altKey && event.shiftKey && event.code === 'KeyF') {
            event.preventDefault()
            event.stopPropagation()
            void formatFile()
          }
        }}
      />
      <div className="editor-status">
        <span aria-live="polite">
          {feedback ||
            (readonly
              ? readOnly
                ? 'Bundled demo · Read only'
                : stale
                  ? 'Previous run · Read only'
                  : 'Generated · Read only'
              : name.endsWith('.ts')
                ? 'TypeScript'
                : 'JavaScript')}
        </span>
        <span>
          Ln {position.lineNumber}, Col {position.column}
        </span>
      </div>
    </section>
  )
}
