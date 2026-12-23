import { useState } from 'react'

const position = (value: number) => Math.min(72, Math.max(34, value))

export function PaneDivider() {
  const [width, setWidth] = useState(56)

  function resize(divider: HTMLElement, value: number) {
    const next = position(Math.round(value))
    divider.parentElement!.style.setProperty('--editor-width', next + '%')
    setWidth(next)
  }

  return (
    <div
      role="separator"
      aria-label="Editor width"
      aria-orientation="vertical"
      aria-valuenow={width}
      aria-valuemin={34}
      aria-valuemax={72}
      title="Drag or use arrow keys to resize. Double-click to reset."
      tabIndex={0}
      className="divider-handle"
      onDoubleClick={(event) => resize(event.currentTarget, 56)}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={(event) => {
        const divider = event.currentTarget
        if (!divider.hasPointerCapture(event.pointerId)) return
        const rect = divider.parentElement!.getBoundingClientRect()
        resize(divider, ((event.clientX - rect.left - divider.offsetWidth / 2) / rect.width) * 100)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') resize(event.currentTarget, 56)
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          resize(event.currentTarget, width + (event.key === 'ArrowLeft' ? -3 : 3))
        }
      }}
    />
  )
}
