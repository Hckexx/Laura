import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Hero, { HeroSkeleton } from '../components/Hero'
import Row, { Grid, SectionHeader } from '../components/Row'
import { ErrorState, btn } from '../components/States'
import Icon from '../components/Icon'
import { discover, fetchGenres, fetchMovieList, fetchTrending, fetchTvList, toCards } from '../lib/api'
import { useCards } from '../lib/queries'
import { useTitle } from '../lib/hooks'

/** Movies and TV share one browse page: a hero, a few rows, and a genre grid with "load more". */
export default function Browse({ kind }: { kind: 'movie' | 'tv' }) {
  const isMovie = kind === 'movie'
  useTitle(isMovie ? 'Movies' : 'TV Shows')
  const [genre, setGenre] = useState<number | undefined>()
  const [pages, setPages] = useState(1)

  const trending = useCards(['trending', kind], () => fetchTrending(isMovie ? 'movies' : 'tv'), kind)
  const popular = useCards([kind, 'popular'], () => (isMovie ? fetchMovieList('popular') : fetchTvList('popular')), kind)
  const top = useCards([kind, 'top'], () => (isMovie ? fetchMovieList('top-rated') : fetchTvList('top-rated')), kind)
  const extra = useCards([kind, 'extra'], () => (isMovie ? fetchMovieList('now-playing') : fetchTvList('airing-today')), kind)
  const genres = useQuery({ queryKey: ['genres', kind], queryFn: () => fetchGenres(kind), staleTime: 24 * 3600_000 })

  const grid = useQuery({
    queryKey: ['discover', kind, genre, pages],
    enabled: genre !== undefined,
    queryFn: async () => {
      const all = await Promise.all(Array.from({ length: pages }, (_, i) => discover(kind, genre, i + 1)))
      return toCards(all.flat(), kind)
    },
    staleTime: 10 * 60_000,
  })

  return (
    <div>
      {trending.isLoading ? <HeroSkeleton /> : trending.data?.length ? <Hero cards={trending.data} /> : null}
      <div className="relative z-10 mx-auto -mt-6 max-w-[1400px] space-y-12 px-4 pb-6 sm:-mt-10 sm:px-6">
        {trending.isError && popular.isError ? <ErrorState onRetry={() => { trending.refetch(); popular.refetch() }} /> : (
          <>
            <div>
              <SectionHeader title="Genres" />
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                <Chip active={genre === undefined} onClick={() => { setGenre(undefined); setPages(1) }}>Featured</Chip>
                {(genres.data ?? []).map((g) => (
                  <Chip key={g.id} active={genre === g.id} onClick={() => { setGenre(g.id); setPages(1) }}>{g.name}</Chip>
                ))}
              </div>
            </div>

            {genre !== undefined ? (
              <div>
                {grid.isError ? <ErrorState onRetry={() => grid.refetch()} /> : <Grid cards={grid.data} loading={grid.isLoading} />}
                {grid.data && grid.data.length > 0 ? (
                  <div className="mt-8 flex justify-center">
                    <button onClick={() => setPages((p) => p + 1)} disabled={grid.isFetching} className={btn('glass')}>
                      {grid.isFetching ? 'Loading…' : <>Load more <Icon name="down" size={16} /></>}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <Row title="Popular" cards={popular.data} loading={popular.isLoading} />
                <Row title={isMovie ? 'In theatres' : 'Airing today'} cards={extra.data} loading={extra.isLoading} />
                <Row title="Top rated" cards={top.data} loading={top.isLoading} />
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} aria-pressed={active} className="chip">{children}</button>
}
