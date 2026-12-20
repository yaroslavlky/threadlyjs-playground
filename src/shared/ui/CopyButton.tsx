import { Check, Copy, Link2, X } from 'lucide-react'
import { useState, useEffect } from 'react'

export function CopyButton({
  value,
  label,
  share = false,
}: {
  value: () => string
  label: string
  share?: boolean
}) {
  const [result, setResult] = useState('')
  useEffect(() => {
    if (!result) return
    const id = setTimeout(() => setResult(''), 1800)
    return () => clearTimeout(id)
  }, [result])
  const Icon = result ? (result === 'Copied' ? Check : X) : share ? Link2 : Copy
  async function copy() {
    try {
      await navigator.clipboard.writeText(value())
      setResult('Copied')
    } catch {
      setResult('Copy failed')
    }
  }
  return (
    <button
      className={share ? 'btn btn-sm share' : 'btn btn-sm btn-square btn-ghost'}
      onClick={copy}
      title={result || label}
      aria-label={result || label}
    >
      <Icon size={16} />
      {share && <span>{result || 'Share'}</span>}
    </button>
  )
}
