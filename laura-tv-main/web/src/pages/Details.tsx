import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Icon from '../components/Icon'
import Row from '../components/Row'
import SaveButtons from '../components/SaveButtons'
import ShareButton from '../components/ShareButton'
import Trailer from '../components/Trailer'
import InfoHero from '../components/InfoHero'
import Tabs, { Facts } from '../components/Tabs'
import EpisodeGrid from '../components/EpisodeGrid'
import { PosterImage } from '../components/Poster'
import { ErrorState, PageLoader, btn } from '../components/States'
import {
  fetchCredits, fetchMovie, fetchSeason, fetchSimilar, fetchTv, fetchVideos, img, mediaToCard, toCards, trailerKey, watchPath, yearOf,
} from '../lib/api'
import { historyFor } from '../lib/library'
import { formatDate, formatRuntime } from '../lib/format'
import { isNotFound } from '../lib/http'
import { useTitle } from '../lib/hooks'
import NotFound from './NotFound'
import type { Card } from '../lib/types'

type Tab = 'episodes' | 'about' | 'cast' | 'similar'
const money = (n?: number) => (n ? `$${n.toLocaleString()}` : undefined)
const names = (a?: { name: string }[]) => (a?.length ? a.map((x) => x.name).join(', ') : undefined)
const languages: Record<string, string> = { en: 'English', ja: 'Japanese', ko: 'Korean', es: 'Spanish', fr: 'French', de: 'German', hi: 'Hindi', zh: 'Chinese', it: 'Italian', pt: 'Portuguese', ru: 'Russian', ta: 'Tamil', te: 'Telugu' }

export default function Details({ kind }: { kind: 'movie' | 'tv' }) {
  const id = Number(useParams().id)
  const isMovie = kind === 'movie'
  const [season, setSeason] = useState(1)
  const [trailer, setTrailer] = useState(false)
  const [tab, setTab] = useState<Tab>(isMovie ? 'about' : 'episodes')
  const ok = Number.isFinite(id)

  const main = useQuery({ queryKey: [kind, id], queryFn: () => (isMovie ? fetchMovie(id) : fetchTv(id)), enabled: ok, staleTime: 15 * 60_000 })
  const credits = useQuery({ queryKey: [kind, id, 'credits'], queryFn: () => fetchCredits(kind, id), enabled: ok, staleTime: 3600_000 })
  const similar = useQuery({ queryKey: [kind, id, 'similar'], queryFn: () => fetchSimilar(kind, id), enabled: ok, staleTime: 3600_000 })
  const videos = useQuery({ queryKey: [kind, id, 'videos'], queryFn: () => fetchVideos(kind, id), enabled: ok, staleTime: 3600_000 })
  const seasonQ = useQuery({ queryKey: ['tv', id, 'season', season], queryFn: () => fetchSeason(id, season), enabled: !isMovie && ok && !!main.data, staleTime: 3600_000 })

  const m = main.data
  const title: string | undefined = m?.title ?? m?.name
  useTitle(title)
  const seasons = useMemo(() => (m?.seasons ?? []).filter((s: any) => s.season_number > 0), [m])
  const saved = ok ? historyFor(kind, id) : undefined

  useEffect(() => { setTab(isMovie ? 'about' : 'episodes'); setSeason(1) }, [kind, id, isMovie])
  useEffect(() => {
    if (!isMovie && saved?.season) setSeason(saved.season)
    else if (seasons.length && !seasons.some((s: any) => s.season_number === season)) setSeason(seasons[0].season_number)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seasons.length, saved?.season])

  if (!ok || (main.isError && isNotFound(main.error))) return <NotFound />
  if (main.isLoading) return <PageLoader />
  if (main.isError || !m) return <ErrorState onRetry={() => main.refetch()} />

  const card = mediaToCard(m, kind) as Card
  const key = trailerKey(videos.data ?? [])
  const cast: any[] = (credits.data?.cast ?? []).slice(0, 18)
  const crew: any[] = credits.data?.crew ?? []
  const directors = crew.filter((c) => c.job === 'Director').map((c) => c.name)
  const episodes: any[] = seasonQ.data?.episodes ?? []
  const playTo = isMovie ? watchPath('movie', id) : saved ? watchPath('tv', id, saved.season, saved.episode) : watchPath('tv', id, seasons[0]?.season_number ?? 1, 1)
  const resumeLabel = saved ? (isMovie ? 'Resume' : `Resume S${saved.season ?? 1} E${saved.episode ?? 1}`) : isMovie ? 'Play movie' : 'Play S1 E1'
  const date = m.release_date ?? m.first_air_date
  const similarCards = toCards(similar.data, kind)

  const tabs: { id: Tab; label: string; count?: number }[] = [
    ...(!isMovie ? [{ id: 'episodes' as Tab, label: 'Episodes', count: m.number_of_episodes }] : []),
    { id: 'about', label: 'About' },
    ...(cast.length ? [{ id: 'cast' as Tab, label: 'Cast' }] : []),
    ...(similarCards.length || similar.isLoading ? [{ id: 'similar' as Tab, label: 'More like this' }] : []),
  ]

  return (
    <div>
      <InfoHero
        previewKey={key}
        backdrop={img(m.backdrop_path, 'original')} poster={img(m.poster_path, 'w500')} title={title ?? ''} tagline={m.tagline}
        rating={m.vote_average || undefined}
        meta={[
          yearOf(date), isMovie ? formatRuntime(m.runtime) : m.number_of_seasons ? `${m.number_of_seasons} season${m.number_of_seasons > 1 ? 's' : ''}` : undefined,
          m.status === 'Ended' || m.status === 'Canceled' ? m.status : undefined,
        ]}
        genres={(m.genres ?? []).map((g: any) => g.name)} overview={m.overview}
        actions={
          <>
            <Link to={playTo} className={btn('primary', 'lg')}><Icon name="play" size={18} fill /> {resumeLabel}</Link>
            <SaveButtons card={card} />
            {key ? <button onClick={() => setTrailer(true)} className={btn('glass', 'lg')}><Icon name="film" size={18} /> Trailer</button> : null}
            <ShareButton title={title} />
          </>
        }
      />

      <div className="mx-auto max-w-[1400px] px-4 pb-8 sm:px-6">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />

        <div className="pt-8">
          {tab === 'episodes' && !isMovie ? (
            <section>
              {seasons.length > 1 ? (
                <div className="no-scrollbar -mx-4 mb-7 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                  {seasons.map((s: any) => (
                    <button key={s.id} className="chip" aria-pressed={s.season_number === season} onClick={() => setSeason(s.season_number)}>
                      {s.name?.startsWith('Season') ? `Season ${s.season_number}` : s.name}
                    </button>
                  ))}
                </div>
              ) : null}
              {seasonQ.isLoading ? (
                <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i}><div className="skeleton aspect-video rounded-2xl" /><div className="skeleton mt-3 h-4 w-2/3 rounded" /></div>)}</div>
              ) : seasonQ.isError ? <ErrorState onRetry={() => seasonQ.refetch()} title="Episodes did not load" /> : (
                <EpisodeGrid hrefFor={(n) => watchPath('tv', id, season, n)}
                  episodes={episodes.map((e) => {
                    const inSaved = saved?.season === season
                    const cur = inSaved && saved?.episode === e.episode_number
                    const done = inSaved && (saved?.episode ?? 0) > e.episode_number
                    return {
                      number: e.episode_number, title: e.name || `Episode ${e.episode_number}`, still: img(e.still_path, 'w500'),
                      runtime: e.runtime || undefined, date: formatDate(e.air_date), overview: e.overview,
                      state: cur ? 'current' : done ? 'watched' : undefined,
                      progress: cur && saved?.durationSeconds && saved.positionSeconds ? saved.positionSeconds / saved.durationSeconds : undefined,
                    }
                  })} />
              )}
            </section>
          ) : null}

          {tab === 'about' ? (
            <section className="grid gap-12 lg:grid-cols-[1fr_320px]">
              <div className="space-y-10">
                {m.overview ? <div><h2 className="font-display text-2xl font-bold">Storyline</h2><p className="mt-3 max-w-[70ch] text-[16px] leading-[1.75] text-ink/75">{m.overview}</p></div> : null}
                <div>
                  <h2 className="font-display mb-5 text-2xl font-bold">Details</h2>
                  <Facts items={[
                    ['Status', m.status],
                    [isMovie ? 'Release date' : 'First aired', formatDate(date)],
                    !isMovie ? ['Last aired', formatDate(m.last_air_date)] : ['Runtime', formatRuntime(m.runtime)],
                    ['Language', languages[m.original_language] ?? m.original_language?.toUpperCase()],
                    [isMovie ? 'Director' : 'Created by', directors.length && isMovie ? directors.join(', ') : names(m.created_by)],
                    !isMovie ? ['Network', names(m.networks)] : ['Budget', money(m.budget)],
                    isMovie ? ['Box office', money(m.revenue)] : ['Episodes', m.number_of_episodes ? `${m.number_of_episodes} across ${m.number_of_seasons} season${m.number_of_seasons > 1 ? 's' : ''}` : undefined],
                    ['Studios', names(m.production_companies?.slice(0, 4))],
                    ['Countries', names(m.production_countries)],
                  ]} />
                </div>
              </div>
              <aside className="panel h-fit p-6">
                <h3 className="text-sm font-semibold text-muted">Audience score</h3>
                <p className="font-display mt-2 text-5xl font-bold text-accent">{m.vote_average ? m.vote_average.toFixed(1) : '–'}<span className="ml-1 text-lg font-medium text-faint">/ 10</span></p>
                <p className="mt-1 text-[13px] text-faint">{m.vote_count ? `${m.vote_count.toLocaleString()} votes on TMDB` : 'No votes yet'}</p>
                <div className="mt-6 h-px bg-line" />
                <Link to={playTo} className={`${btn('primary')} mt-6 w-full`}><Icon name="play" size={16} fill /> {resumeLabel}</Link>
              </aside>
            </section>
          ) : null}

          {tab === 'cast' ? (
            <section className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
              {cast.map((p) => (
                <div key={p.id} className="text-center">
                  <div className="mx-auto aspect-square w-full overflow-hidden rounded-full bg-surface-2 ring-1 ring-line">
                    <PosterImage src={img(p.profile_path, 'w185')} alt={p.name} className="h-full w-full object-top" />
                  </div>
                  <p className="mt-3 line-clamp-1 text-sm font-semibold">{p.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted">{p.character}</p>
                </div>
              ))}
            </section>
          ) : null}

          {tab === 'similar' ? <Row title="More like this" cards={similarCards} loading={similar.isLoading} /> : null}
        </div>
      </div>
      {trailer && key ? <Trailer videoKey={key} onClose={() => setTrailer(false)} /> : null}
    </div>
  )
}
