import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Grid } from '../components/Row'
import { ErrorState, btn } from '../components/States'
import Icon from '../components/Icon'
import { discoverFiltered, toCards } from '../lib/api'
import { categoryBySlug, discoverParams, sorts, type Sort } from '../lib/categories'
import { useTitle } from '../lib/hooks'
import NotFound from './NotFound'

export default function Category() {
  const { slug } = useParams()
  const c = categoryBySlug(slug)
  useTitle(c?.name ?? 'Explore')
  const tabs = [c?.movie ? 'movie' : null, c?.tv ? 'tv' : null].filter(Boolean) as ('movie' | 'tv')[]
  const [tabPick, setTab] = useState<'movie' | 'tv'>('movie')
  const [sort, setSort] = useState<Sort>('popular')
  const [pages, setPages] = useState(1)
  const tab = tabs.includes(tabPick) ? tabPick : tabs[0]

  const q = useQuery({
    queryKey: ['category', slug, tab, sort, pages],
    enabled: Boolean(c && tab),
    queryFn: async () => {
      const genres = (tab === 'movie' ? c!.movie : c!.tv)!
      const all = await Promise.all(Array.from({ length: pages }, (_, i) => discoverFiltered(tab, discoverParams(genres, tab, sort, i + 1))))
      return toCards(all.flat(), tab)
    },
    staleTime: 10 * 60_000,
  })

  if (!c || !tab) return <NotFound />
  const reset = () => setPages(1)

  return (
    <div>
      <div className="relative -mt-16 overflow-hidden pt-28 sm:pt-32" style={{ background: `linear-gradient(180deg, hsl(${c.hue} 36% 17%), var(--color-bg) 92%)` }}>
        <div className="mx-auto max-w-[1400px] px-4 pb-8 sm:px-6">
          <Link to="/explore" className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"><Icon name="left" size={15} /> All categories</Link>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-6xl">{c.name}</h1>
          <p className="mt-2 text-[15px] text-ink/65">{c.tagline}</p>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 pb-6 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          {tabs.length > 1 ? (
            <div className="flex gap-2" role="tablist">
              {tabs.map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => { setTab(t); reset() }} className={`chip ${tab === t ? 'on' : ''}`}>{t === 'movie' ? 'Movies' : 'Series'}</button>
              ))}
            </div>
          ) : null}
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {sorts.map((s) => (
              <button key={s.id} aria-pressed={sort === s.id} onClick={() => { setSort(s.id); reset() }} className={`chip ${sort === s.id ? 'on' : ''}`}>{s.label}</button>
            ))}
          </div>
        </div>

        {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : <Grid cards={q.data} loading={q.isLoading} />}
        {q.data && q.data.length > 0 ? (
          <div className="mt-8 flex justify-center">
            <button onClick={() => setPages((p) => p + 1)} disabled={q.isFetching} className={btn('glass')}>
              {q.isFetching ? 'Loading…' : <>Load more <Icon name="down" size={16} /></>}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
