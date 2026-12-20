import { Search, X, ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router'
import { examples, groups } from '../../entities/example'

export function Sidebar({ close }: { close?: () => void }) {
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, .monaco-editor'))
      )
        return
      if (!input.current?.offsetWidth) return
      event.preventDefault()
      input.current.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  const match = (title: string) => title.toLowerCase().includes(query.trim().toLowerCase())
  return (
    <nav className="sidebar" aria-label="Examples">
      <div className="sidebar-heading">
        Examples <span>{examples.length}</span>
        {close && (
          <button className="btn btn-ghost btn-square" aria-label="Close examples" onClick={close}>
            <X size={18} />
          </button>
        )}
      </div>
      <label className="input input-sm search-box">
        <Search size={16} />
        <input
          type="search"
          aria-label="Search examples"
          placeholder="Search examples"
          ref={input}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {!query && <kbd className="kbd kbd-xs">/</kbd>}
      </label>
      <div className="groups">
        {groups.map((group) => {
          const visible = group.examples.filter((item) =>
            match([item.title, item.description, ...Object.values(item.files)].join(' ')),
          )
          if (!visible.length) return null
          return (
            <div key={group.title}>
              <h2>{group.title}</h2>
              {visible.map(({ id, icon: Icon, title }) => (
                <NavLink key={id} to={'/' + id} onClick={close}>
                  <Icon size={17} />
                  <span>{title}</span>
                </NavLink>
              ))}
            </div>
          )
        })}
        {!examples.some((item) =>
          match([item.title, item.description, ...Object.values(item.files)].join(' ')),
        ) && <p className="hint">No matching examples.</p>}
      </div>
      <a
        className="package-link"
        href="https://www.npmjs.com/package/@threadlyjs/core"
        target="_blank"
        rel="noreferrer"
      >
        @threadlyjs/core <ArrowUpRight size={14} />
      </a>
    </nav>
  )
}
