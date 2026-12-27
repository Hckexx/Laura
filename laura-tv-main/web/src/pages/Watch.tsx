import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Icon from '../components/Icon'
import EpisodeList from '../components/EpisodeList'
import { Button, ErrorState, Spinner, btn } from '../components/States'
import {
  detailPath, fetchAnime, fetchAnimeEpisodes, fetchAnimeTmdb, fetchMovie, fetchSeason, fetchTv, img, watchPath,
} from '../lib/api'
import { animeProviders, providers, type Provider } from '../lib/providers'
import { applyProviderConfig, useRemoteConfig } from '../lib/remote'
import { originAllowed, parsePlayerMessage, withResume, type PlaybackUpdate } from '../lib/progress'
import { getLastUsedServer, getRememberedServer, historyFor, isFinished, rememberLastUsedServer, rememberServer, upsertHistory, type HistoryRecord } from '../lib/library'
import { ApiError } from '../lib/http'
import { SHIELD_LABEL, SHIELD_LEVELS, sandboxFor, useShield } from '../lib/shield'
import { formatClock } from '../lib/format'
import { useTitle } from '../lib/hooks'
import type { ProviderId, WatchType } from '../lib/types'
import { getAutoSwitch, reportServer } from '../lib/health'
import { toast } from '../lib/toast'
import { noteWatch, resetWatch } from '../lib/watchtime'
import ShareButton from '../components/ShareButton'
import ReportProblem from '../components/ReportProblem'
import NotFound from './NotFound'

const SLOW_AFTER_MS = 15000
const NEXT_COUNTDOWN = 10

function animeErrorText(e: unknown): string {
  if (e instanceof ApiError) {
    switch (e.code) {
      case 'NO_MAPPING': return 'No stream source for this anime yet.'
      case 'LOW_CONFIDENCE': return 'We could not match this anime to a stream source with confidence.'
      case 'EPISODE_OUT_OF_RANGE': return 'This episode is not available yet.'
      case 'MAPPING_UNAVAILABLE': return 'The anime mapping is still loading on the server. Try again in a moment.'
      case 'TMDB_UNAVAILABLE': return 'The movie database is not responding. Try again in a moment.'
    }
  }
  return 'The server did not answer. It may be waking up, so try again in a few seconds.'
}

export default function Watch() {
  const params = useParams()
  const type = (['movie', 'tv', 'mal'].includes(params.type ?? '') ? params.type : undefined) as WatchType | undefined
  const id = Number(params.id)
  const [search] = useSearchParams()
  const navigate = useNavigate()

  const season = type === 'tv' ? Math.max(1, Number(search.get('s')) || 1) : undefined
  const episode = type === 'movie' ? undefined : Math.max(1, Number(search.get('e')) || 1)
  const valid = !!type && Number.isFinite(id) && id > 0

  // ---------- titles and episode lists
  const movie = useQuery({ queryKey: ['movie', id], queryFn: () => fetchMovie(id), enabled: valid && type === 'movie', staleTime: 15 * 60_000 })
  const show = useQuery({ queryKey: ['tv', id], queryFn: () => fetchTv(id), enabled: valid && type === 'tv', staleTime: 15 * 60_000 })
  const seasonQ = useQuery({ queryKey: ['tv', id, 'season', season], queryFn: () => fetchSeason(id, season!), enabled: valid && type === 'tv', staleTime: 3600_000 })
  const anime = useQuery({ queryKey: ['anime', id], queryFn: () => fetchAnime(id), enabled: valid && type === 'mal', staleTime: 15 * 60_000 })
  const animeEps = useQuery({ queryKey: ['anime', id, 'episodes'], queryFn: () => fetchAnimeEpisodes(id), enabled: valid && type === 'mal', staleTime: 30 * 60_000 })
  const mapped = useQuery({
    queryKey: ['anime-tmdb', id, episode], queryFn: () => fetchAnimeTmdb(id, episode),
    enabled: valid && type === 'mal', staleTime: 60 * 60_000, retry: false,
  })

  const title: string | undefined = type === 'movie' ? movie.data?.title : type === 'tv' ? show.data?.name : anime.data?.title
  const poster: string | null = type === 'movie' ? movie.data?.poster_path ?? null : type === 'tv' ? show.data?.poster_path ?? null : anime.data?.posterUrl ?? null

  const tvEpisodes: any[] = seasonQ.data?.episodes ?? []
  const tvSeasons: any[] = (show.data?.seasons ?? []).filter((s: any) => s.season_number > 0)
  const tvEp = tvEpisodes.find((e) => e.episode_number === episode)
  const animeList = useMemo(() => {
    if (type !== 'mal') return []
    if (animeEps.data && animeEps.data.length) return animeEps.data
    const n = anime.data?.episodes
    return n ? Array.from({ length: n }, (_, i) => ({ number: i + 1, title: `Episode ${i + 1}` })) : []
  }, [type, animeEps.data, anime.data?.episodes])
  const animeEp = animeList.find((e) => e.number === episode)
  const episodeName: string | undefined = type === 'tv' ? tvEp?.name : type === 'mal' ? animeEp?.title : undefined
  useTitle(title ? `${title}${episode ? ` · E${episode}` : ''}` : 'Watch')

  // ---------- next / previous
  const next = useMemo(() => {
    if (type === 'tv') {
      const idx = tvEpisodes.findIndex((e) => e.episode_number === episode)
      if (idx >= 0 && idx < tvEpisodes.length - 1) return watchPath('tv', id, season, tvEpisodes[idx + 1].episode_number)
      const nextSeason = tvSeasons.find((s) => s.season_number > (season ?? 1))
      if (idx >= 0 && nextSeason) return watchPath('tv', id, nextSeason.season_number, 1)
    }
    if (type === 'mal' && episode) {
      const last = animeList.length ? animeList[animeList.length - 1].number : anime.data?.episodes ?? undefined
      if (last === undefined || episode < last) return watchPath('mal', id, undefined, episode + 1)
    }
    return null
  }, [type, id, season, episode, tvEpisodes, tvSeasons, animeList, anime.data?.episodes])
  const prev = useMemo(() => {
    if (!episode || episode <= 1) return null
    if (type === 'tv') return watchPath('tv', id, season, episode - 1)
    if (type === 'mal') return watchPath('mal', id, undefined, episode - 1)
    return null
  }, [type, id, season, episode])

  // ---------- servers
  const remote = useRemoteConfig()
  const baseList: Provider[] = type === 'mal' ? animeProviders : providers
  const list = useMemo(() => applyProviderConfig(baseList, remote.providers), [baseList, remote.providers])
  const mediaKey = `${type}:${id}`
  const [providerId, setProviderId] = useState<ProviderId>(list[0].id)
  useEffect(() => {
    const remembered = type && Number.isFinite(id) ? getRememberedServer(type, id) : null
    const lastUsed = getLastUsedServer()
    const preferred = lastUsed && list.some((p) => p.id === lastUsed) ? lastUsed : remembered
    const ok = preferred && list.some((p) => p.id === preferred)
    setProviderId(ok ? preferred! : list[0].id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaKey])
  const provider = list.find((p) => p.id === providerId) ?? list[0]
  const [shield, setShield] = useShield(provider.id)
  const pick = (p: Provider) => { setProviderId(p.id); rememberLastUsedServer(p.id); if (type) rememberServer(type, id, p.id) }
  const tryAnother = () => { const i = list.findIndex((p) => p.id === provider.id); pick(list[(i + 1) % list.length]) }

  // ---------- what the player actually loads
  const target = useMemo(() => {
    type Target = { tmdbId: number; kind: 'movie' | 'tv'; s?: number; e?: number }
    if (type === 'movie') return { tmdbId: id, kind: 'movie' } as Target
    if (type === 'tv') return { tmdbId: id, kind: 'tv', s: season, e: episode } as Target
    if (mapped.data) return { tmdbId: mapped.data.tmdbId, kind: mapped.data.mediaType, s: mapped.data.season, e: mapped.data.episode } as Target
    return null
  }, [type, id, season, episode, mapped.data])

  // Resume point is read once per episode so progress updates never reload the player.
  const resumeAt = useMemo(() => {
    if (!type) return undefined
    const h = historyFor(type, id)
    if (!h || h.episode !== episode || h.season !== season || isFinished(h)) return undefined
    return h.positionSeconds && h.positionSeconds > 10 ? h.positionSeconds : undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaKey, season, episode])

  // Iris plays anime directly from the MAL id and has separate Sub and Dub servers.
  const viaMal = type === 'mal' && !!provider.animeUrl
  const [audio, setAudio] = useState<'sub' | 'dub'>(() => { try { return localStorage.getItem('lauratv.audio') === 'dub' ? 'dub' : 'sub' } catch { return 'sub' } })
  const pickAudio = (a: 'sub' | 'dub') => { setAudio(a); try { localStorage.setItem('lauratv.audio', a) } catch { /* ignore */ } }
  const baseUrl = viaMal ? provider.animeUrl!(id, episode ?? 1, audio) : target ? provider.getUrl(target.tmdbId, target.kind, target.s, target.e) : null
  const [reloadKey, setReloadKey] = useState(0)
  const [theater, setTheater] = useState(() => { try { return localStorage.getItem('lauratv.theater') === '1' } catch { return false } })
  const toggleTheater = () => setTheater((v) => { const n = !v; try { localStorage.setItem('lauratv.theater', n ? '1' : '0') } catch { /* ignore */ } return n })
  const src = baseUrl ? withResume(baseUrl, provider.id, resumeAt) : null
  const frameKey = `${baseUrl}|${provider.id}|${reloadKey}|${shield}`

  // ---------- load state (no automatic switching: the viewer decides)
  const [loaded, setLoaded] = useState(false)
  const [slow, setSlow] = useState(false)
  const startedAt = useRef(0)
  const autoTries = useRef(0)
  const tryAnotherRef = useRef(tryAnother)
  tryAnotherRef.current = tryAnother
  useEffect(() => { autoTries.current = 0 }, [mediaKey])
  useEffect(() => {
    setLoaded(false); setSlow(false)
    if (!src) return
    startedAt.current = Date.now()
    const pid = provider.id
    const t = setTimeout(() => {
      setSlow(true)
      reportServer(pid, false)
      // Optional: move on by itself (twice at most per title), so nobody has to sit and wait.
      if (getAutoSwitch() && autoTries.current < 2) {
        autoTries.current += 1
        toast('Server was slow, trying another', { kind: 'info' })
        tryAnotherRef.current()
      }
    }, SLOW_AFTER_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameKey, src])
  const reported = useRef('')
  useEffect(() => {
    if (!loaded || !startedAt.current || reported.current === frameKey) return
    reported.current = frameKey
    reportServer(provider.id, true, Date.now() - startedAt.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, frameKey])

  // ---------- progress
  const pos = useRef<{ position?: number; duration?: number }>({})
  const lastSave = useRef(0)
  const [ended, setEnded] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)

  const record = useCallback((patch?: Partial<HistoryRecord>) => {
    if (!type || !title) return
    const existing = historyFor(type, id)
    const sameEp = existing && existing.episode === episode && existing.season === season
    upsertHistory({
      mediaId: id, mediaType: type, title, poster, season, episode, episodeName, providerId: provider.id,
      positionSeconds: pos.current.position ?? (sameEp ? existing?.positionSeconds : undefined),
      durationSeconds: pos.current.duration ?? (sameEp ? existing?.durationSeconds : undefined),
      updatedAt: Date.now(), ...patch,
    })
  }, [type, id, title, poster, season, episode, episodeName, provider.id])

  // New episode or title: reset the live counters and register it in Continue watching.
  useEffect(() => {
    resetWatch(); pos.current = {}; lastSave.current = 0; setEnded(false); setCountdown(null)
  }, [mediaKey, season, episode])
  useEffect(() => { if (title) record() }, [title, episodeName, mediaKey, season, episode, provider.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const recordRef = useRef(record)
  recordRef.current = record
  useEffect(() => {
    const flush = () => { if (pos.current.position !== undefined) recordRef.current() }
    window.addEventListener('pagehide', flush)
    return () => { window.removeEventListener('pagehide', flush); flush() }
  }, [mediaKey, season, episode])

  const nextRef = useRef(next)
  nextRef.current = next
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (!originAllowed(provider.id, ev.origin)) return
      const u: PlaybackUpdate | null = parsePlayerMessage(provider.id, ev.data)
      if (!u) return
      setLoaded(true)
      if (u.positionSeconds !== undefined) { pos.current.position = u.positionSeconds; if (u.kind === 'progress') noteWatch(u.positionSeconds) }
      if (u.durationSeconds !== undefined) pos.current.duration = u.durationSeconds
      const now = Date.now()
      if (u.kind === 'progress' || u.kind === 'pause') {
        if (now - lastSave.current > 5000) { lastSave.current = now; recordRef.current() }
      }
      if (u.kind === 'play') setEnded(false)
      if (u.kind === 'ended') {
        if (pos.current.duration) pos.current.position = pos.current.duration
        recordRef.current()
        setEnded(true)
        if (nextRef.current) setCountdown(NEXT_COUNTDOWN)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [provider.id])

  // Keyboard shortcuts for the page itself (the player inside the iframe keeps its own keys).
  const playerBox = useRef<HTMLDivElement>(null)
  const prevRef = useRef(prev)
  prevRef.current = prev
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return
      const k = e.key.toLowerCase()
      if (k === 'f') {
        e.preventDefault()
        if (document.fullscreenElement) void document.exitFullscreen?.()
        else void playerBox.current?.requestFullscreen?.()
      } else if (k === 'n' && nextRef.current) { e.preventDefault(); navigate(nextRef.current, { replace: true }) }
      else if (k === 'p' && prevRef.current) { e.preventDefault(); navigate(prevRef.current, { replace: true }) }
      else if (k === 's') { e.preventDefault(); tryAnotherRef.current() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  // Auto-next countdown: in-app navigation, no page reload.
  useEffect(() => {
    if (countdown === null) return
    if (countdown <= 0) { setCountdown(null); if (nextRef.current) navigate(nextRef.current, { replace: true }); return }
    const t = setTimeout(() => setCountdown((c) => (c === null ? c : c - 1)), 1000)
    return () => clearTimeout(t)
  }, [countdown, navigate])

  if (!valid) return <NotFound />

  const loadingMeta = (type === 'movie' && movie.isLoading) || (type === 'tv' && show.isLoading) || (type === 'mal' && anime.isLoading)
  const metaFailed = (type === 'movie' && movie.isError) || (type === 'tv' && show.isError)

  // ---------- sidebar episodes
  const sidebar = type === 'tv' ? (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Episodes</h2>
        {tvSeasons.length > 1 ? (
          <select value={season} onChange={(e) => navigate(watchPath('tv', id, Number(e.target.value), 1), { replace: true })} aria-label="Season"
            className="h-9 rounded-lg bg-surface-2 px-3 text-sm ring-1 ring-line outline-none focus:ring-accent/60">
            {tvSeasons.map((s) => <option key={s.id} value={s.season_number}>{s.name}</option>)}
          </select>
        ) : null}
      </div>
      <EpisodeList compact current={episode} hrefFor={(n) => watchPath('tv', id, season, n)}
        episodes={tvEpisodes.map((e) => ({ number: e.episode_number, title: e.name || `Episode ${e.episode_number}`, still: img(e.still_path, 'w300'), meta: e.runtime ? `${e.runtime} min` : undefined }))} />
    </>
  ) : type === 'mal' ? (
    <>
      <h2 className="mb-3 text-base font-semibold">Episodes</h2>
      <EpisodeList compact current={episode} hrefFor={(n) => watchPath('mal', id, undefined, n)}
        episodes={animeList.slice(0, 300).map((e) => ({ number: e.number, title: e.title || `Episode ${e.number}`, badge: 'filler' in e && e.filler ? 'Filler' : undefined }))} />
    </>
  ) : null

  const waitingForMap = type === 'mal' && !viaMal && mapped.isLoading

  return (
    <div className="mx-auto max-w-[1500px] px-0 pb-24 sm:px-6 lg:pb-10">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-0">
        <Link to={detailPath(type!, id)} aria-label="Back to details" className={btn('glass', 'md', true)}><Icon name="left" /></Link>
        <div className="min-w-0">
          <h1 className="font-display line-clamp-1 text-lg font-bold sm:text-2xl">{title ?? (loadingMeta ? 'Loading…' : 'Watch')}</h1>
          {type !== 'movie' ? (
            <p className="line-clamp-1 text-[13px] text-muted">
              {type === 'tv' ? `Season ${season} · ` : ''}Episode {episode}{episodeName ? ` · ${episodeName}` : ''}
            </p>
          ) : null}
        </div>
        <button onClick={toggleTheater} aria-pressed={theater} title="Theater mode" className={`${btn('glass', 'md')} ml-auto hidden lg:inline-flex ${theater ? 'text-accent' : ''}`}>
          <Icon name="expand" size={17} /> Theater
        </button>
      </div>

      <div className={`grid gap-6 ${sidebar && !theater ? 'lg:grid-cols-[minmax(0,1fr)_380px]' : ''}`}>
        <div className="min-w-0">
          {/* Player */}
          <div ref={playerBox} className="relative aspect-video w-full overflow-hidden bg-black sm:rounded-[1.4rem] sm:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] sm:ring-1 sm:ring-white/10">
            {waitingForMap ? (
              <Centered><Spinner size={28} /><p className="mt-4 text-sm text-muted">Finding a stream source…</p></Centered>
            ) : !viaMal && mapped.isError ? (
              <Centered>
                <Icon name="alert" size={30} className="text-danger" />
                <p className="mx-auto mt-3 max-w-xs text-sm text-muted">{animeErrorText(mapped.error)}</p>
                <div className="mt-5 flex gap-2.5"><Button size="sm" variant="glass" onClick={() => mapped.refetch()}><Icon name="refresh" size={15} /> Retry</Button>
                  {next ? <Link to={next} className={btn('glass', 'sm')}>Next episode</Link> : null}</div>
              </Centered>
            ) : metaFailed ? (
              <Centered><ErrorState onRetry={() => { movie.refetch(); show.refetch() }} /></Centered>
            ) : src ? (
              <>
                <iframe key={frameKey} src={src} title={title ?? 'Player'} className="absolute inset-0 h-full w-full border-0"
                  allowFullScreen referrerPolicy="no-referrer"
                  allow="autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write"
                  {...(sandboxFor(shield) ? { sandbox: sandboxFor(shield) } : {})}
                  onLoad={() => setLoaded(true)} />
                {!loaded && !slow ? <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black"><Spinner size={30} /></div> : null}
                {slow && !loaded ? (
                  <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-3 rounded-xl bg-black/85 p-3 ring-1 ring-line backdrop-blur sm:inset-x-auto sm:right-3 sm:max-w-sm">
                    <p className="flex-1 text-[13px] text-ink/85">{provider.name} is slow to start.</p>
                    <Button size="sm" variant="glass" onClick={() => setReloadKey((k) => k + 1)}>Retry</Button>
                    <Button size="sm" variant="glass" onClick={() => setShield(SHIELD_LEVELS[(SHIELD_LEVELS.indexOf(shield) + 1) % SHIELD_LEVELS.length])}>Shield: {SHIELD_LABEL[shield]} (change)</Button>
                    <Button size="sm" onClick={tryAnother}>Try another server</Button>
                  </div>
                ) : null}
                {ended && countdown !== null && next ? (
                  <div className="rise absolute bottom-4 right-4 flex items-center gap-3 rounded-xl bg-black/90 p-3.5 ring-1 ring-line backdrop-blur">
                    <div>
                      <p className="text-[13px] font-medium">Next episode in {countdown}s</p>
                      <p className="text-xs text-muted">Playing automatically</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => setCountdown(null)}>Cancel</Button>
                    <Button size="sm" onClick={() => navigate(next, { replace: true })}>Play now</Button>
                  </div>
                ) : null}
              </>
            ) : <Centered><Spinner size={28} /></Centered>}
          </div>

          {/* Controls */}
          <div className="space-y-5 px-4 pt-4 sm:px-0">
            <div className="flex flex-wrap items-center gap-2.5">
              {prev ? <Link to={prev} replace className={btn('glass', 'sm')}><Icon name="left" size={16} /> Previous</Link> : null}
              {next ? <Link to={next} replace className={btn('primary', 'sm')}>Next episode <Icon name="right" size={16} /></Link> : null}
              <button className={btn('glass', 'sm')} onClick={() => setReloadKey((k) => k + 1)}><Icon name="refresh" size={15} /> Reload player</button>
              <ShareButton title={season && episode ? `${title ?? 'Watch'} S${season}E${episode}` : title} />
              <Link to={`/rooms?type=${type}&id=${id}${season ? `&s=${season}` : ''}${episode ? `&e=${episode}` : ''}`} className={btn('glass', 'sm')}><Icon name="users" size={16} /> Watch together</Link>
              {resumeAt ? <span className="text-xs text-muted">Resuming at {formatClock(resumeAt)}</span> : null}
            </div>
            <p className="hidden text-xs text-faint lg:block">Shortcuts: <kbd className="rounded bg-white/10 px-1.5">F</kbd> fullscreen · <kbd className="rounded bg-white/10 px-1.5">N</kbd> next · <kbd className="rounded bg-white/10 px-1.5">P</kbd> previous · <kbd className="rounded bg-white/10 px-1.5">S</kbd> next server</p>

            <div>
              <p className="mb-2.5 text-sm font-medium text-muted">Server</p>
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                {list.map((p) => (
                  <button key={p.id} onClick={() => pick(p)} aria-pressed={p.id === provider.id} className="chip">{p.name}</button>
                ))}
              </div>
              {title ? (
                <div className="mt-4">
                  <ReportProblem title={title} subtitle={episode ? (season ? `S${season} E${episode}` : `Episode ${episode}`) : undefined}
                    mediaType={type ?? 'movie'} mediaId={id} server={provider.id} />
                </div>
              ) : null}
              {viaMal ? (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-sm font-medium text-muted">Audio</span>
                  <div className="inline-flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10" role="group" aria-label="Audio">
                    {(['sub', 'dub'] as const).map((a) => (
                      <button key={a} onClick={() => pickAudio(a)} aria-pressed={audio === a}
                        className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${audio === a ? 'bg-accent text-black' : 'text-muted hover:text-ink'}`}>{a === 'sub' ? 'Sub' : 'Dub'}</button>
                    ))}
                  </div>
                  <span className="text-xs text-faint">Sub and dub are separate streams. If one is missing, try the other.</span>
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                <div className="inline-flex items-center gap-3">
                  <span className="text-sm font-medium text-muted">Shield</span>
                  <div className="inline-flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10" role="group" aria-label="Shield level">
                    {SHIELD_LEVELS.map((l) => (
                      <button key={l} onClick={() => setShield(l)} aria-pressed={shield === l}
                        className={`rounded-full px-3 py-1.5 text-sm font-medium transition sm:px-4 ${shield === l ? 'bg-accent text-black' : 'text-muted hover:text-ink'}`}>{SHIELD_LABEL[l]}</button>
                    ))}
                  </div>
                </div>
                <p className="min-w-[220px] flex-1 text-xs leading-relaxed text-faint">
                  Strict blocks pop-ups and redirects. If a server says it detects a sandbox, try Balanced, then Relaxed (allows pop-ups), then Off. Remembered per server.
                </p>
              </div>
            </div>

            {type === 'tv' && tvEp?.overview ? <p className="max-w-3xl text-sm leading-relaxed text-muted">{tvEp.overview}</p> : null}
          </div>
        </div>

        {sidebar ? <aside className="thin-scroll max-h-[calc(100vh-120px)] overflow-y-auto px-4 sm:px-0 lg:sticky lg:top-20 lg:self-start lg:pr-1">{sidebar}</aside> : null}
      </div>
    </div>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">{children}</div>
}
