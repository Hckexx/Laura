import { useState } from 'react'
import { Grid } from '../components/Row'
import Tabs from '../components/Tabs'
import { TopTen } from '../components/Rails'
import { ErrorState } from '../components/States'
import { fetchMovieList, fetchTrending, fetchTvList } from '../lib/api'
import { useAnimeHome, useCards } from '../lib/queries'
import { useTitle } from '../lib/hooks'

type Tab = 'movies' | 'tv' | 'anime' | 'alltime'
const tabs: { id: Tab; label: string }[] = [
  { id: 'movies', label: 'Movies today' },
  { id: 'tv', label: 'Series today' },
  { id: 'anime', label: 'Anime' },
  { id: 'alltime', label: 'Best of all time' },
]

/** Top 10 for every kind of title, with the rest of the chart underneath. */
export default function Top() {
  useTitle('Top 10')
  const [tab, setTab] = useState<Tab>('movies')
  const movies = useCards(['trending', 'movies'], () => fetchTrending('movies'), 'movie')
  const tv = useCards(['trending', 'tv'], () => fetchTrending('tv'), 'tv')
  const best = useCards(['movies', 'top'], () => fetchMovieList('top-rated'), 'movie')
  const bestTv = useCards(['tv', 'top-rated'], () => fetchTvList('top-rated'), 'tv')
  const anime = useAnimeHome()

  const sources = {
    movies: { cards: movies.data, loading: movies.isLoading, error: movies.isError, retry: () => movies.refetch(), title: 'Top 10 movies today', sub: 'What everyone is watching right now' },
    tv: { cards: tv.data, loading: tv.isLoading, error: tv.isError, retry: () => tv.refetch(), title: 'Top 10 series today', sub: 'Most watched series right now' },
    anime: { cards: anime.data?.top, loading: anime.isLoading, error: anime.isError, retry: () => anime.refetch(), title: 'Top 10 anime', sub: 'Highest ranked on MyAnimeList' },
    alltime: { cards: [...(best.data ?? []).slice(0, 10), ...(bestTv.data ?? []).slice(0, 10)], loading: best.isLoading || bestTv.isLoading, error: best.isError && bestTv.isError, retry: () => { best.refetch(); bestTv.refetch() }, title: 'Best of all time', sub: 'Top rated films, then series' },
  } as const
  const s = sources[tab]
  const rest = (s.cards ?? []).slice(10)

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-6 pt-8 sm:px-6 sm:pt-12">
      <h1 className="font-display text-4xl font-bold sm:text-5xl">Top 10</h1>
      <div className="mt-6"><Tabs tabs={tabs} value={tab} onChange={setTab} /></div>
      <div className="mt-10 space-y-12">
        {s.error ? <ErrorState onRetry={s.retry} /> : (
          <>
            <TopTen title={s.title} subtitle={s.sub} cards={s.cards} loading={s.loading} />
            {rest.length > 0 ? (
              <section>
                <h2 className="font-display mb-4 text-xl font-bold">More to watch</h2>
                <Grid cards={rest} />
              </section>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
