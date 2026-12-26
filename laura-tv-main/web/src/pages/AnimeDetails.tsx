import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Icon from '../components/Icon'
import SaveButtons from '../components/SaveButtons'
import ShareButton from '../components/ShareButton'
import InfoHero from '../components/InfoHero'
import Tabs, { Facts } from '../components/Tabs'
import EpisodeList from '../components/EpisodeList'
import { ErrorState, PageLoader, btn } from '../components/States'
import { animeToCard, fetchAnime, fetchAnimeEpisodes, watchPath } from '../lib/api'
import { historyFor } from '../lib/library'
import { isNotFound } from '../lib/http'
import { useTitle } from '../lib/hooks'
import NotFound from './NotFound'

const PAGE = 60
type Tab = 'episodes' | 'about'

export default function AnimeDetails() {
  const id = Number(useParams().id)
  const [shown, setShown] = useState(PAGE)
  const [tab, setTab] = useState<Tab>('episodes')
  const a = useQuery({ queryKey: ['anime', id], queryFn: () => fetchAnime(id), enabled: Number.isFinite(id), staleTime: 15 * 60_000 })
  const eps = useQuery({ queryKey: ['anime', id, 'episodes'], queryFn: () => fetchAnimeEpisodes(id), enabled: Number.isFinite(id), staleTime: 30 * 60_000 })
  useTitle(a.data?.title)

  if (!Number.isFinite(id) || (a.isError && isNotFound(a.error))) return <NotFound />
  if (a.isLoading) return <PageLoader />
  if (a.isError || !a.data) return <ErrorState onRetry={() => a.refetch()} />

  const x = a.data
  const saved = historyFor('mal', id)
  const total = x.episodes ?? undefined
  // If the episode list is empty (long-running or unreleased titles), fall back to 1..N.
  const list = eps.data && eps.data.length > 0
    ? eps.data
    : total ? Array.from({ length: total }, (_, i) => ({ number: i + 1, title: `Episode ${i + 1}` })) : []
  const playEp = saved?.episode ?? 1

  return (
    <div>
      <InfoHero
        backdrop={x.bannerUrl ?? x.posterUrl} poster={x.posterUrl} title={x.title} subtitle={x.titleJapanese} rating={x.score} blurBackdrop previewKey={x.trailerKey}
        meta={[x.type, x.year ? String(x.year) : undefined, total ? `${total} episodes` : x.status, x.duration]}
        genres={x.genres} overview={x.synopsis}
        actions={
          <>
            <Link to={watchPath('mal', id, undefined, playEp)} className={btn('primary', 'lg')}><Icon name="play" size={18} fill /> {saved ? `Resume E${playEp}` : 'Play episode 1'}</Link>
            <SaveButtons card={animeToCard(x)} />
            <ShareButton title={x.title} />
          </>
        }
      />

      <div className="mx-auto max-w-[1400px] px-4 pb-8 sm:px-6">
        <Tabs tabs={[{ id: 'episodes', label: 'Episodes', count: list.length || undefined }, { id: 'about', label: 'About' }]} value={tab} onChange={setTab} />
        <div className="pt-8">
          {tab === 'episodes' ? (
            eps.isLoading ? <div className="grid gap-2 sm:grid-cols-2">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-[68px] rounded-xl" />)}</div> :
            list.length === 0 ? <ErrorState onRetry={() => eps.refetch()} title="No episode list yet" text="Episodes appear once the title starts airing." /> : (
              <>
                <EpisodeList className="sm:grid sm:grid-cols-2 sm:gap-3 sm:space-y-0" current={saved?.episode} hrefFor={(n) => watchPath('mal', id, undefined, n)}
                  episodes={list.slice(0, shown).map((e) => ({
                    number: e.number, title: e.title || `Episode ${e.number}`,
                    meta: 'aired' in e && e.aired ? new Date(e.aired as string).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : undefined,
                    badge: 'filler' in e && e.filler ? 'Filler' : 'recap' in e && e.recap ? 'Recap' : undefined,
                  }))} />
                {list.length > shown ? <div className="mt-7 flex justify-center"><button className={btn('glass')} onClick={() => setShown((s) => s + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button></div> : null}
              </>
            )
          ) : (
            <section className="max-w-[900px] space-y-10">
              {x.synopsis ? <div><h2 className="font-display text-2xl font-bold">Synopsis</h2><p className="mt-3 max-w-[70ch] text-[16px] leading-[1.75] text-ink/75">{x.synopsis}</p></div> : null}
              <div>
                <h2 className="font-display mb-5 text-2xl font-bold">Details</h2>
                <Facts items={[
                  ['Type', x.type], ['Status', x.status], ['Episodes', total ? String(total) : undefined], ['Episode length', x.duration],
                  ['Season', x.season ? `${x.season[0].toUpperCase()}${x.season.slice(1)}${x.year ? ` ${x.year}` : ''}` : x.year ? String(x.year) : undefined],
                  ['Rating', x.rating], ['MyAnimeList score', x.score ? x.score.toFixed(2) : undefined], ['Genres', x.genres?.join(', ')],
                ]} />
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
