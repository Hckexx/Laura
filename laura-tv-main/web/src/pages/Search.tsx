import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSearch } from '../lib/search'
import Icon from '../components/Icon'
import { Grid } from '../components/Row'
import { Empty, ErrorState } from '../components/States'
import { clearRecentSearches, useRecentSearches } from '../lib/library'
import { useDebounced, useTitle } from '../lib/hooks'
import type { Card } from '../lib/types'

type Tab = 'all' | 'movie' | 'tv' | 'mal'
const tabs: { id: Tab; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'movie', label: 'Movies' }, { id: 'tv', label: 'TV' }, { id: 'mal', label: 'Anime' },
]

export default function Search() {
  useTitle('Search')
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(params.get('q') ?? '')
  const [tab, setTab] = useState<Tab>('all')
  const recents = useRecentSearches()
  const q = useDebounced(text.trim(), 400)

  const urlQ = params.get('q') ?? ''
  // Pick up searches started from the navbar without overwriting what is being typed.
  useEffect(() => { if (urlQ && urlQ !== q) setText(urlQ) }, [urlQ]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (q.length >= 2) setParams({ q }, { replace: true })
  }, [q, setParams])

  const results = useSearch(q)

  const d = results.data
  const merged: Card[] = d ? d.all : []
  const shown = !d ? [] : tab === 'all' ? merged : d[tab]

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <label className="flex h-16 items-center gap-3 rounded-full bg-white/[0.06] px-6 ring-1 ring-white/10 transition focus-within:bg-white/10 focus-within:ring-accent/60">
        <Icon name="search" className="text-muted" />
        <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Search movies, series and anime"
          className="w-full bg-transparent text-base outline-none placeholder:text-faint" />
        {text ? <button onClick={() => { setText(''); setParams({}) }} aria-label="Clear" className="text-muted hover:text-ink"><Icon name="x" size={18} /></button> : null}
      </label>

      {q.length < 2 ? (
        recents.length > 0 ? (
          <div className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-medium text-muted">Recent searches</h2>
              <button onClick={clearRecentSearches} className="text-xs text-faint hover:text-accent">Clear</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recents.map((r) => (
                <button key={r} onClick={() => setText(r)} className="chip">{r}</button>
              ))}
            </div>
          </div>
        ) : <Empty icon="search" title="Find something to watch" text="Search by title. Anime is included." />
      ) : (
        <>
          <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar">
            {tabs.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className="chip">
                {t.label}{d ? <span className="ml-1.5 opacity-60">{t.id === 'all' ? merged.length : d[t.id].length}</span> : null}
              </button>
            ))}
          </div>
          <div className="mt-6">
            {results.isError ? <ErrorState onRetry={() => results.refetch()} title="Search failed" /> :
              results.isLoading ? <Grid loading count={12} /> :
              shown.length === 0 ? <Empty icon="search" title={`No results for "${q}"`} text="Check the spelling or try a different title." /> :
              <>{d?.similar ? <p className="mb-4 text-sm text-muted">Showing similar titles for “{q}”.</p> : null}<Grid cards={shown} /></>}
          </div>
        </>
      )}
    </div>
  )
}
