import { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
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
  const text = all[name]!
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
  return (
    <section className="code-panel" aria-label="Code">
      <div className="panel-bar files">
        {Object.keys(all).map((file) => (
          <button
            key={file}
            className="file"
            aria-pressed={name === file}
            onClick={() => select(file)}
          >
            {file.split('/').pop()}
            {file === entry && edited && <span className="edit-dot" title="Modified" />}
          </button>
        ))}
        <div className="tools">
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
      <div ref={container} className="editor-surface" />
      <div className="editor-status">
        <span>
          {readonly
            ? readOnly
              ? 'Bundled demo · Read only'
              : stale
                ? 'Previous run · Read only'
                : 'Generated · Read only'
            : name.endsWith('.ts')
              ? 'TypeScript'
              : 'JavaScript'}
        </span>
        <span>
          Ln {position.lineNumber}, Col {position.column}
        </span>
      </div>
    </section>
  )
}
