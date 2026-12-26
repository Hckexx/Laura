import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import Hero, { HeroSkeleton } from '../components/Hero'
import Row from '../components/Row'
import ContinueRow from '../components/ContinueRow'
import { TopTen, WideRow } from '../components/Rails'
import { ErrorState } from '../components/States'
import { fetchMovieList, fetchSimilar, fetchTrending, fetchTv, fetchTvList, toCards } from '../lib/api'
import { loadNewEpisodes } from '../lib/newEpisodes'
import { useAnimeHome, useCards } from '../lib/queries'
import { myList, watchLater, useHistory } from '../lib/library'
import { useTitle } from '../lib/hooks'
import { Link } from 'react-router-dom'
import Icon, { type IconName } from '../components/Icon'
import { btn } from '../components/States'
import { useRelease } from '../lib/release'
import CategoryTile from '../components/CategoryTile'
import GenreRow from '../components/GenreRow'
import { SectionHeader } from '../components/Row'
import { categories, categoryBySlug, type Category } from '../lib/categories'
import type { Card } from '../lib/types'

const tiles: { to: string; label: string; hint: string; icon: IconName }[] = [
  { to: '/movies', label: 'Movies', hint: 'Every genre', icon: 'film' },
  { to: '/tv', label: 'Series', hint: 'Binge-ready', icon: 'tv' },
  { to: '/anime', label: 'Anime', hint: 'Sub & dub', icon: 'spark' },
  { to: '/rooms', label: 'Watch together', hint: 'Sync with friends', icon: 'users' },
]

function JumpIn() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <Link key={t.to} to={t.to} className="lift group flex items-center gap-3.5 rounded-2xl bg-surface p-4 ring-1 ring-line">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent transition group-hover:bg-accent group-hover:text-accent-ink"><Icon name={t.icon} size={21} /></span>
          <span className="min-w-0">
            <span className="font-display block text-[15px] font-semibold">{t.label}</span>
            <span className="block truncate text-xs text-muted">{t.hint}</span>
          </span>
        </Link>
      ))}
    </div>
  )
}

function CategoryStrip() {
  return (
    <section className="group/rail">
      <SectionHeader title="Categories" subtitle="Pick a mood, not just a genre" action={{ label: 'See all', to: '/explore' }} />
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {categories.map((c) => <CategoryTile key={c.slug} c={c} compact />)}
      </div>
    </section>
  )
}

const genreRows = ['action', 'comedy', 'scifi', 'thriller', 'animation', 'crime', 'documentary']
  .map((s) => categoryBySlug(s))
  .filter((c): c is Category => Boolean(c))

function AppBand() {
  const { data } = useRelease()
  if (!data) return null
  return (
    <section className="relative overflow-hidden rounded-[1.75rem] bg-surface p-7 ring-1 ring-line sm:p-10">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/15 blur-3xl" />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-lg">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Take LauraTV with you</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">The Android app remembers where you stopped and opens straight back into your show.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={data.url} className={btn('primary', 'lg')} rel="noopener"><Icon name="download" size={18} /> Download APK{data.version ? ` v${data.version}` : ''}</a>
          <a href="/#app" className={btn('glass', 'lg')}>How to install</a>
          <a href="/#tv" className={btn('glass', 'lg')}><Icon name="tv" size={18} /> Get it for TV</a>
          <a href="/#install" className={btn('glass', 'lg')}><Icon name="phone" size={18} /> iPhone / web app</a>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  useTitle()
  const history = useHistory()
  const later = watchLater.use()
  const saved = myList.use()
  const followed = useMemo(() => {
    const seen = new Set<number>()
    const out: { id: number; title: string; posterPath: string | null; seenSeason?: number; seenEpisode?: number }[] = []
    for (const r of history) if (r.mediaType === 'tv' && !seen.has(r.mediaId)) { seen.add(r.mediaId); out.push({ id: r.mediaId, title: r.title, posterPath: r.poster, seenSeason: r.season, seenEpisode: r.episode }) }
    for (const s of saved) if (s.mediaType === 'tv' && !seen.has(s.mediaId)) { seen.add(s.mediaId); out.push({ id: s.mediaId, title: s.title, posterPath: s.poster }) }
    return out
  }, [history, saved])
  const newEpsQ = useQuery({
    queryKey: ['new-episodes', followed.slice(0, 12).map((f) => `${f.id}:${f.seenSeason ?? ''}:${f.seenEpisode ?? ''}`).join(',')],
    enabled: followed.length > 0,
    staleTime: 6 * 3_600_000,
    queryFn: async () => {
      const hits = await loadNewEpisodes(followed, (id) => fetchTv(id))
      return hits.map((n) => {
        const f = followed.find((x) => x.id === n.id)!
        return { label: n.label, card: { type: 'tv' as const, id: n.id, title: f.title, poster: f.posterPath } }
      })
    },
  })
  const newEps = newEpsQ.data ?? []
  const trendingMovies = useCards(['trending', 'movies'], () => fetchTrending('movies'), 'movie')
  const trendingTv = useCards(['trending', 'tv'], () => fetchTrending('tv'), 'tv')
  const popularMovies = useCards(['movies', 'popular'], () => fetchMovieList('popular'), 'movie')
  const topMovies = useCards(['movies', 'top'], () => fetchMovieList('top-rated'), 'movie')
  const popularTv = useCards(['tv', 'popular'], () => fetchTvList('popular'), 'tv')
  const airingToday = useCards(['tv', 'airing'], () => fetchTvList('airing-today'), 'tv')
  const anime = useAnimeHome()

  // "Because you watched": similar titles to the latest movie or series in your history.
  const lastWatched = history.find((r) => r.mediaType === 'movie' || r.mediaType === 'tv')
  const becauseQ = useQuery({
    queryKey: ['because', lastWatched?.mediaType, lastWatched?.mediaId],
    enabled: !!lastWatched,
    staleTime: 6 * 3_600_000,
    queryFn: async () => toCards(await fetchSimilar(lastWatched!.mediaType as 'movie' | 'tv', lastWatched!.mediaId), lastWatched!.mediaType as 'movie' | 'tv'),
  })
  const because = useMemo(() => {
    const seen = new Set(history.map((r) => `${r.mediaType}:${r.mediaId}`))
    return (becauseQ.data ?? []).filter((c) => c.poster && !seen.has(`${c.type}:${c.id}`)).slice(0, 16)
  }, [becauseQ.data, history])

  const hero = useMemo<Card[]>(() => {
    const a = trendingMovies.data ?? []
    const b = trendingTv.data ?? []
    const out: Card[] = []
    for (let i = 0; i < 4; i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]) }
    return out.slice(0, 6)
  }, [trendingMovies.data, trendingTv.data])

  const failed = trendingMovies.isError && trendingTv.isError && popularMovies.isError
  const heroLoading = trendingMovies.isLoading || trendingTv.isLoading

  return (
    <div>
      {heroLoading ? <HeroSkeleton /> : hero.length ? <Hero cards={hero} /> : null}
      <div className="mx-auto max-w-[1400px] space-y-12 px-4 pb-6 pt-8 sm:px-6 sm:pt-10">
        <JumpIn />
        <CategoryStrip />
        {failed ? (
          <ErrorState onRetry={() => { trendingMovies.refetch(); trendingTv.refetch(); popularMovies.refetch() }} />
        ) : (
          <>
            {history.length > 0 ? <ContinueRow /> : null}
            {newEps.length > 0 ? (
              <Row title="New episodes" subtitle="Fresh episodes of shows you follow"
                cards={newEps.map((n) => n.card)} renderExtra={(c) => ({ badge: newEps.find((n) => n.card.id === c.id)?.label })} />
            ) : null}
            {lastWatched && because.length >= 4 ? (
              <Row title={`Because you watched ${lastWatched.title}`} cards={because} loading={becauseQ.isLoading} />
            ) : null}
            <TopTen title="Top 10 today" subtitle="Most watched movies right now" cards={trendingMovies.data} loading={trendingMovies.isLoading} />
            <WideRow title="Trending series" cards={trendingTv.data} loading={trendingTv.isLoading} action={{ label: 'Browse series', to: '/tv' }} />
            {later.length > 0 ? (
              <Row title="Watch later" action={{ label: 'See all', to: '/library?tab=later' }}
                cards={later.slice(0, 20).map((s) => ({ type: s.mediaType, id: s.mediaId, title: s.title, poster: s.poster, year: s.year }))} />
            ) : null}
            <WideRow title="Anime airing now" cards={anime.data?.airing} loading={anime.isLoading} action={{ label: 'All anime', to: '/anime' }} />
            <Row title="Popular movies" cards={popularMovies.data} loading={popularMovies.isLoading} action={{ label: 'Browse movies', to: '/movies' }} />
            <WideRow title="On TV today" cards={airingToday.data} loading={airingToday.isLoading} />
            <AppBand />
            <Row title="Top rated" subtitle="Critically loved films" cards={topMovies.data} loading={topMovies.isLoading} />
            <Row title="Popular series" cards={popularTv.data} loading={popularTv.isLoading} />
            {genreRows.map((c) => <GenreRow key={c.slug} c={c} />)}
          </>
        )}
      </div>
    </div>
  )
}
