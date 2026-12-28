import { useState } from 'react'
import { Grid } from '../components/Row'
import Tabs from '../components/Tabs'
import { ErrorState } from '../components/States'
import { fetchMovieList, fetchTvList } from '../lib/api'
import { useAnimeHome, useCards } from '../lib/queries'
import { useTitle } from '../lib/hooks'

type Tab = 'cinemas' | 'soon' | 'tv' | 'anime'
const tabs: { id: Tab; label: string }[] = [
  { id: 'cinemas', label: 'In cinemas' },
  { id: 'soon', label: 'Coming soon' },
  { id: 'tv', label: 'On TV today' },
  { id: 'anime', label: 'New anime' },
]

/** Everything that is new or about to be: films in cinemas, coming soon, series airing today, this season's anime. */
export default function New() {
  useTitle('New and upcoming')
  const [tab, setTab] = useState<Tab>('cinemas')
  const cinemas = useCards(['movies', 'extra'], () => fetchMovieList('now-playing'), 'movie')
  const soon = useCards(['movies', 'upcoming'], () => fetchMovieList('upcoming'), 'movie')
  const tv = useCards(['tv', 'airing'], () => fetchTvList('airing-today'), 'tv')
  const anime = useAnimeHome()

  const q = tab === 'cinemas' ? cinemas : tab === 'soon' ? soon : tab === 'tv' ? tv : null
  const cards = tab === 'anime' ? [...(anime.data?.season ?? []), ...(anime.data?.airing ?? [])].filter((a, i, all) => all.findIndex((x) => x.id === a.id) === i) : q?.data
  const loading = tab === 'anime' ? anime.isLoading : !!q?.isLoading
  const failed = tab === 'anime' ? anime.isError : !!q?.isError

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-6 pt-8 sm:px-6 sm:pt-12">
      <h1 className="font-display text-4xl font-bold sm:text-5xl">New and upcoming</h1>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">What just arrived, and what is on its way.</p>
      <div className="mt-6"><Tabs tabs={tabs} value={tab} onChange={setTab} /></div>
      <div className="mt-8">
        {failed ? <ErrorState onRetry={() => (tab === 'anime' ? anime.refetch() : q?.refetch())} /> : <Grid cards={cards} loading={loading} />}
      </div>
    </div>
  )
}
