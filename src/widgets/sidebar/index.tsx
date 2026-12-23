import { Search, X, ArrowUpRight, MonitorPlay } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router'
import { examples, groups } from '../../entities/example'

export type Filter = 'All' | 'Code' | 'Demos'
export function Sidebar({
  close,
  filter,
  setFilter,
}: {
  close?: () => void
  filter: Filter
  setFilter: (filter: Filter) => void
}) {
  const [query, setQuery] = useState('')
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!query) list.current?.querySelector('.active')?.scrollIntoView({ block: 'nearest' })
  }, [filter, query])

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

  const terms = query.toLowerCase().trim().split(/\s+/)
  const match = (item: (typeof examples)[number]) => {
    if (!query) return true
    const text = [
      item.title,
      item.description,
      item.id,
      ...Object.keys(item.files),
      ...Object.values(item.files),
    ]
      .join(' ')
      .toLowerCase()
    return terms.every((term) => text.includes(term))
  }
  const visibleGroups = groups
    .map((group) => ({
      ...group,
      examples: group.examples.filter(
        (item) => (filter === 'All' || (filter === 'Demos') === !!item.lab) && match(item),
      ),
    }))
    .filter((group) => group.examples.length)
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
          placeholder="Find examples"
          ref={input}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Enter') list.current?.querySelector('a')?.click()
            if (event.key === 'Escape' && query) {
              event.preventDefault()
              setQuery('')
            }
          }}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {!query && <kbd className="kbd kbd-xs">/</kbd>}
      </label>
      <div className="example-filters" role="group" aria-label="Example type">
        {(['All', 'Code', 'Demos'] as const).map((type) => (
          <button key={type} aria-pressed={type === filter} onClick={() => setFilter(type)}>
            {type}
          </button>
        ))}
      </div>
      <div className="groups" ref={list}>
        {visibleGroups.map((group) => {
          return (
            <div key={group.title}>
              <h2>{group.title}</h2>
              {group.examples.map(({ id, icon: Icon, title, lab }) => (
                <NavLink key={id} to={'/' + id} onClick={close}>
                  <Icon size={17} />
                  <span>{title}</span>
                  {lab && <MonitorPlay className="demo-icon" aria-hidden size={14} />}
                </NavLink>
              ))}
            </div>
          )
        })}
        {!visibleGroups.length && (
          <div className="hint">
            No matches here.{' '}
            <button
              onClick={() => {
                setFilter('All')
                setQuery('')
                input.current?.focus()
              }}
            >
              Clear filters
            </button>
          </div>
        )}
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
