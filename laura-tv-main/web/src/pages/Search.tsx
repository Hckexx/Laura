import { useEffect, useMemo, useState } from 'react'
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

const decades = [
  { id: 'any', label: 'Any year', test: (_: number) => true },
  { id: '2020', label: '2020s', test: (y: number) => y >= 2020 },
  { id: '2010', label: '2010s', test: (y: number) => y >= 2010 && y < 2020 },
  { id: '2000', label: '2000s', test: (y: number) => y >= 2000 && y < 2010 },
  { id: 'old', label: 'Older', test: (y: number) => y < 2000 },
]
const ratings = [{ id: 0, label: 'Any rating' }, { id: 6, label: '6+' }, { id: 7, label: '7+' }, { id: 8, label: '8+' }]
type Sort = 'relevance' | 'rating' | 'newest'

export default function Search() {
  useTitle('Search')
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(params.get('q') ?? '')
  const [tab, setTab] = useState<Tab>('all')
  const [decade, setDecade] = useState('any')
  const [minRating, setMinRating] = useState(0)
  const [sort, setSort] = useState<Sort>('relevance')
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
  const base = !d ? [] : tab === 'all' ? merged : d[tab]
  const filtering = decade !== 'any' || minRating > 0 || sort !== 'relevance'
  const shown = useMemo(() => {
    const dec = decades.find((x) => x.id === decade)!
    let list = base.filter((c) => {
      if (minRating > 0 && (c.rating ?? 0) < minRating) return false
      if (decade !== 'any') { const y = Number.parseInt(c.year ?? '', 10); if (!Number.isFinite(y) || !dec.test(y)) return false }
      return true
    })
    if (sort === 'rating') list = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    if (sort === 'newest') list = [...list].sort((a, b) => (Number.parseInt(b.year ?? '0', 10) || 0) - (Number.parseInt(a.year ?? '0', 10) || 0))
    return list
  }, [base, decade, minRating, sort])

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
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
            {decades.map((x) => <button key={x.id} onClick={() => setDecade(x.id)} aria-pressed={decade === x.id} className="chip">{x.label}</button>)}
            <span className="mx-1 w-px shrink-0 bg-white/10" aria-hidden />
            {ratings.map((x) => <button key={x.id} onClick={() => setMinRating(x.id)} aria-pressed={minRating === x.id} className="chip">{x.label}</button>)}
            <span className="mx-1 w-px shrink-0 bg-white/10" aria-hidden />
            {(['relevance', 'rating', 'newest'] as Sort[]).map((x) => <button key={x} onClick={() => setSort(x)} aria-pressed={sort === x} className="chip">{x === 'relevance' ? 'Best match' : x === 'rating' ? 'Top rated' : 'Newest'}</button>)}
          </div>
          <div className="mt-6">
            {results.isError ? <ErrorState onRetry={() => results.refetch()} title="Search failed" /> :
              results.isLoading ? <Grid loading count={12} /> :
              shown.length === 0 ? <Empty icon="search" title={`No results for "${q}"`} text={filtering ? 'Try loosening the filters.' : 'Check the spelling or try a different title.'} /> :
              <>{d?.similar ? <p className="mb-4 text-sm text-muted">Showing similar titles for “{q}”.</p> : null}<Grid cards={shown} /></>}
          </div>
        </>
      )}
    </div>
  )
}
