import { useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { PosterImage } from './Poster'
import { Spinner } from './States'
import { detailPath } from '../lib/api'
import { useSearch } from '../lib/search'
import { useDebounced } from '../lib/hooks'

const kindLabel = { movie: 'Movie', tv: 'Series', mal: 'Anime' } as const

export default function SearchBox() {
  const navigate = useNavigate()
  const loc = useLocation()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const wrap = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()
  const q = useDebounced(text.trim(), 280)
  const { data, isFetching, isError } = useSearch(q)
  const results = (data?.all ?? []).slice(0, 7)
  const pending = text.trim().length >= 2 && (q !== text.trim() || isFetching) && !data

  useEffect(() => { setOpen(false); setActive(-1); if (!loc.pathname.startsWith('/search')) setText('') }, [loc.pathname])
  useEffect(() => { setActive(-1) }, [q])
  useEffect(() => {
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [])
  useEffect(() => {
    const slash = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? '')
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); input.current?.focus(); setOpen(true) }
    }
    document.addEventListener('keydown', slash)
    return () => document.removeEventListener('keydown', slash)
  }, [])

  const showPanel = open && text.trim().length >= 2
  const seeAll = () => { const t = text.trim(); if (t) { setOpen(false); navigate(`/search?q=${encodeURIComponent(t)}`) } }
  const go = (i: number) => { const c = results[i]; if (c) { setOpen(false); navigate(detailPath(c.type, c.id)) } }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % Math.max(1, results.length + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? results.length : a - 1)) }
    else if (e.key === 'Escape') { setOpen(false); input.current?.blur() }
    else if (e.key === 'Enter') { e.preventDefault(); if (active >= 0 && active < results.length) go(active); else seeAll() }
  }

  return (
    <div ref={wrap} className="relative">
      <label className={`flex h-11 items-center gap-2.5 rounded-full bg-white/[0.07] px-4 ring-1 ring-white/10 backdrop-blur transition-all duration-300 focus-within:bg-white/10 focus-within:ring-accent/60 ${open ? 'w-72 md:w-96' : 'w-44 md:w-60'}`}>
        <Icon name="search" size={17} className="shrink-0 text-muted" />
        <input
          ref={input} value={text} role="combobox" aria-expanded={showPanel} aria-controls={listId} aria-autocomplete="list" aria-label="Search"
          onChange={(e) => { setText(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onKeyDown={onKey}
          placeholder="Search titles" autoComplete="off" spellCheck={false}
          className="w-full bg-transparent text-sm outline-none placeholder:text-faint"
        />
        {text ? (
          <button type="button" aria-label="Clear search" onClick={() => { setText(''); input.current?.focus() }} className="text-muted hover:text-ink"><Icon name="x" size={16} /></button>
        ) : (
          <kbd className="hidden rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[11px] text-faint md:block">Ctrl K</kbd>
        )}
      </label>

      {showPanel ? (
        <div id={listId} role="listbox" className="rise absolute right-0 top-14 z-50 w-[min(94vw,460px)] overflow-hidden rounded-2xl bg-[#12151a]/95 shadow-2xl shadow-black/70 ring-1 ring-white/10 backdrop-blur-xl">
          {pending ? (
            <div className="flex items-center gap-3 px-5 py-6 text-sm text-muted"><Spinner size={18} /> Searching…</div>
          ) : isError ? (
            <p className="px-5 py-6 text-sm text-muted">Search is not responding. The server may be waking up, so try again in a moment.</p>
          ) : results.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">No matches for “{text.trim()}”.</p>
          ) : (
            <>
              <ul className="p-2">
                {results.map((c, i) => (
                  <li key={`${c.type}-${c.id}`} role="option" aria-selected={i === active}>
                    <button type="button" onMouseEnter={() => setActive(i)} onClick={() => go(i)}
                      className={`flex w-full items-center gap-3.5 rounded-xl p-2 text-left transition ${i === active ? 'bg-white/[0.08]' : ''}`}>
                      <div className="h-[60px] w-10 shrink-0 overflow-hidden rounded-lg bg-surface-2"><PosterImage src={c.poster} alt={c.title} className="h-full w-full" /></div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-[14.5px] font-medium">{c.title}</p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                          <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${c.type === 'mal' ? 'bg-accent/15 text-accent' : 'bg-white/[0.07] text-ink/80'}`}>{kindLabel[c.type]}</span>
                          {c.year ? <span>{c.year}</span> : null}
                          {c.rating ? <span className="inline-flex items-center gap-1"><Icon name="star" size={11} fill className="text-accent" />{c.rating.toFixed(1)}</span> : null}
                        </p>
                      </div>
                      <Icon name="right" size={16} className="shrink-0 text-faint" />
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" onMouseEnter={() => setActive(results.length)} onClick={seeAll}
                className={`flex w-full items-center justify-between border-t border-white/[0.07] px-5 py-3.5 text-sm transition ${active === results.length ? 'bg-white/[0.08] text-ink' : 'text-muted hover:text-ink'}`}>
                <span>See all results for “{text.trim()}”</span>
                <span className="text-faint">{data ? data.all.length : ''}</span>
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
