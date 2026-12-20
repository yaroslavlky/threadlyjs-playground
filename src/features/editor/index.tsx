import { useEffect, useRef, useState } from 'react'
import { LockKeyhole, RotateCcw, Workflow } from 'lucide-react'
import { CopyButton } from '../../shared/ui/CopyButton'
import { openEditor } from './monaco'

type Props = {
  code: string
  generated: string
  edited: boolean
  onChange: (value: string) => void
  onReset: () => void
  errorLine?: number
}

export default function CodePanel({
  code,
  generated,
  edited,
  onChange,
  onReset,
  errorLine,
}: Props) {
  const [worker, setWorker] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const active = useRef<ReturnType<typeof openEditor> | null>(null)
  const [position, setPosition] = useState({ lineNumber: 1, column: 1 })
  const readonly = worker && Boolean(generated)
  const text = readonly ? generated : code

  useEffect(() => {
    const editor = openEditor(container.current!, code)
    active.current = editor
    const { instance, model, workerModel } = editor
    instance.onDidChangeCursorPosition((event) => setPosition(event.position))
    model.onDidChangeContent(() => onChange(model.getValue()))
    return () => {
      active.current = null
      instance.dispose()
      model.dispose()
      workerModel.dispose()
    }
  }, [onChange])

  useEffect(() => {
    if (!generated) setWorker(false)
    const { instance, model, workerModel } = active.current!
    const target = readonly ? workerModel : model
    if (target.getValue() !== text) target.setValue(text)
    if (target !== instance.getModel()) {
      instance.setModel(target)
      instance.updateOptions({
        readOnly: readonly,
        ariaLabel: readonly ? 'Generated worker code' : 'JavaScript editor',
      })
      setPosition(instance.getPosition()!)
    }
  }, [text, generated, readonly])

  useEffect(() => {
    if (!errorLine || readonly) return
    active.current?.instance.revealLineInCenter(errorLine)
    active.current?.instance.setPosition({ lineNumber: errorLine, column: 1 })
  }, [errorLine, readonly])

  return (
    <section className="code-panel" aria-label="Code">
      <div className="panel-bar files">
        <button className="file" aria-pressed={!readonly} onClick={() => setWorker(false)}>
          <span className="js-icon">JS</span>main.js
          {edited && <span className="edit-dot" title="Modified" />}
        </button>
        {generated && (
          <button
            className="file"
            aria-pressed={readonly}
            title="Generated worker from the last run"
            onClick={() => setWorker(true)}
          >
            <Workflow size={15} />
            worker.js
            <LockKeyhole size={12} />
          </button>
        )}
        <div className="tools">
          <button
            className="btn btn-ghost btn-sm btn-square"
            title="Reset example"
            aria-label="Reset example"
            disabled={!edited}
            onClick={() => {
              setWorker(false)
              onReset()
            }}
          >
            <RotateCcw size={15} />
          </button>
          <CopyButton label="Copy code" value={() => text} />
        </div>
      </div>
      <div ref={container} className="editor-surface" />
      <div className="editor-status">
        <span>{readonly ? 'Generated · Read only' : 'JavaScript'}</span>
        <span>
          Ln {position.lineNumber}, Col {position.column}
        </span>
      </div>
    </section>
  )
}
