import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Icon from '../components/Icon'
import { Avatar } from '../components/Layout'
import { PosterImage } from '../components/Poster'
import { Button, Empty, Spinner } from '../components/States'
import {
  animeToCard, fetchAnimeTmdb, fetchMovie, fetchTv, img, searchAnime, searchMovies, searchTv, toCards, watchPath,
} from '../lib/api'
import { providers } from '../lib/providers'
import { originAllowed, parsePlayerMessage, playerCommand, withResume } from '../lib/progress'
import { useProfile } from '../lib/library'
import { clearIdentity, emitAck, localizeRoom, getSocket, loadIdentity, normalizeLocator, saveIdentity, SYNC_SERVERS } from '../lib/cowatch'
import type { CoMedia, CoMessage, CoParticipant, CoPlayback, CoRoom, JoinPayload } from '../lib/cowatch'
import { toast } from '../lib/toast'
import { SHIELD_LABEL, SHIELD_LEVELS, sandboxFor, useShield } from '../lib/shield'
import { useDebounced, useTitle } from '../lib/hooks'
import type { Card } from '../lib/types'

const syncProviders = providers.filter((p) => SYNC_SERVERS.includes(p.id))
const actionId = () => `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export default function Room() {
  const code = normalizeLocator(useParams().code ?? '')
  const navigate = useNavigate()
  const location = useLocation()
  const profile = useProfile()
  useTitle(`Room ${code}`)

  const [room, setRoom] = useState<CoRoom | null>(null)
  const [selfId, setSelfId] = useState('')
  const [status, setStatus] = useState<'connecting' | 'live' | 'reconnecting' | 'error'>('connecting')
  const [errorText, setErrorText] = useState('')
  const [copied, setCopied] = useState(false)
  const [reload, setReload] = useState(0)

  const roomRef = useRef<CoRoom | null>(null)
  roomRef.current = room
  const selfRef = useRef('')
  selfRef.current = selfId
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const suppressUntil = useRef(0)
  const lastProgress = useRef<{ t: number; at: number } | null>(null)
  const handled = useRef('')
  const nameRef = useRef(profile)
  nameRef.current = profile
  const pendingChat = useRef<string[]>([])
  const [floats, setFloats] = useState<{ id: string; emoji: string; name: string; left: number }[]>([])

  const isHost = Boolean(room && selfId && room.hostId === selfId)
  const media = room?.media ?? null
  const playback = room?.playback

  // ---------- connection (joins, and re-joins after every reconnect)
  useEffect(() => {
    if (code.length < 3) return
    let dead = false
    let cleanup = () => {}
    const join = async (): Promise<boolean> => {
      const stored = loadIdentity(code)
      const res = await emitAck<JoinPayload>('room:join', { roomCode: code, displayName: nameRef.current.name, reconnectToken: stored?.reconnectToken })
      if (dead) return true
      if (!res.ok) { setErrorText(res.error.message || 'Could not join this room.'); return false }
      setRoom(localizeRoom(res.room)); setSelfId(res.participantId); setErrorText('')
      saveIdentity(code, { participantId: res.participantId, reconnectToken: res.reconnectToken, displayName: nameRef.current.name })
      pendingChat.current.splice(0).forEach((text) => emitAck('chat:send', { text }))
      return true
    }
    ;(async () => {
      try {
        const s = await getSocket()
        if (dead) return
        const onState = (r: CoRoom) => setRoom(localizeRoom(r))
        const onPlayback = (pb: CoPlayback) => setRoom((r) => (r ? { ...r, playback: { ...pb, updatedAt: Date.now() } } : r))
        const onSync = (sync: Partial<CoPlayback>) => setRoom((r) => (r ? { ...r, playback: { ...r.playback, ...sync, updatedAt: Date.now() } } : r))
        const onMedia = (m: CoMedia | null) => setRoom((r) => (r ? { ...r, media: m } : r))
        const onChat = (m: CoMessage) => setRoom((r) => (r ? { ...r, messages: [...r.messages, m].slice(-200) } : r))
        const onReaction = (r: { id: string; emoji: string; senderName: string }) => {
          setFloats((f) => [...f.slice(-11), { id: r.id, emoji: r.emoji, name: r.senderName, left: 10 + Math.random() * 75 }])
          setTimeout(() => setFloats((f) => f.filter((x) => x.id !== r.id)), 2600)
        }
        const onJoined = (p: CoParticipant) => setRoom((r) => (r ? { ...r, participants: [...r.participants.filter((x) => x.id !== p.id), p] } : r))
        const onLeft = (payload: { participantId?: string; id?: string } | string) => {
          const id = typeof payload === 'string' ? payload : payload.participantId ?? payload.id
          setRoom((r) => (r ? { ...r, participants: r.participants.filter((x) => x.id !== id) } : r))
        }
        const end = (msg: string) => () => { clearIdentity(code); toast(msg); navigate('/rooms') }
        const onKicked = end('You were removed from the room')
        const onClosed = end('The room was closed')
        const onDisconnect = () => { if (roomRef.current) setStatus('reconnecting') }
        const onConnect = async () => {
          if (!roomRef.current) return
          setStatus('reconnecting')
          let ok = await join()
          if (!ok && !dead) { await new Promise((r) => setTimeout(r, 1500)); ok = await join() }
          if (!dead) setStatus(ok ? 'live' : 'error')
        }
        s.on('room:state', onState); s.on('playback:state', onPlayback); s.on('playback:sync', onSync)
        s.on('media:change', onMedia); s.on('chat:message', onChat); s.on('reaction', onReaction)
        s.on('participant:joined', onJoined); s.on('participant:left', onLeft)
        s.on('participant:kicked', onKicked); s.on('room:closed', onClosed)
        s.on('disconnect', onDisconnect); s.on('connect', onConnect)
        cleanup = () => {
          s.off('room:state', onState); s.off('playback:state', onPlayback); s.off('playback:sync', onSync)
          s.off('media:change', onMedia); s.off('chat:message', onChat); s.off('reaction', onReaction)
          s.off('participant:joined', onJoined); s.off('participant:left', onLeft)
          s.off('participant:kicked', onKicked); s.off('room:closed', onClosed)
          s.off('disconnect', onDisconnect); s.off('connect', onConnect)
        }
        const ok = await join()
        if (dead) return
        setStatus(ok ? 'live' : 'error')
        // Host opened the room from a title page: load that title for everyone.
        const initial = (location.state as { initial?: { type: string; id: number; season?: number; episode?: number } } | null)?.initial
        if (ok && initial && (initial.type === 'movie' || initial.type === 'tv') && !roomRef.current?.media) {
          emitAck('media:change', { media: { type: initial.type, id: initial.id, ...(initial.type === 'tv' ? { season: initial.season ?? 1, episode: initial.episode ?? 1 } : {}), providerId: 'embedmaster' } })
        }
      } catch { if (!dead) setStatus('error') }
    })()
    return () => { dead = true; cleanup() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, reload])

  const leaving = useRef(false)
  const leave = async () => {
    if (leaving.current) return
    const host = roomRef.current?.hostId === selfRef.current
    if (host && !window.confirm('You are the host. Leaving ends the room for everyone.')) return
    leaving.current = true
    await emitAck(host ? 'room:close' : 'room:leave', {}, 2500)
    clearIdentity(code); navigate('/rooms')
  }

  const failed = (res: { ok: boolean; error?: { code: string; message: string } }) => {
    if (res.ok) return
    if (/not in a cowatch room|not in room/i.test(res.error?.message ?? '')) setReload((r) => r + 1)
    else toast(res.error?.message ?? 'Something went wrong')
  }

  // ---------- player
  const providerId = media?.providerId ?? 'embedmaster'
  const provider = syncProviders.find((p) => p.id === providerId) ?? providers.find((p) => p.id === providerId) ?? syncProviders[0]
  const [shield, setShield] = useShield(provider.id)
  const expected = playback ? (playback.playing ? playback.currentTime + (Date.now() - playback.updatedAt) / 1000 : playback.currentTime) : 0
  const startAt = useRef(0)
  const mediaKey = media ? `${media.type}:${media.id}:${media.season ?? ''}:${media.episode ?? ''}:${media.providerId}` : ''
  const keyRef = useRef('')
  if (keyRef.current !== mediaKey) { keyRef.current = mediaKey; startAt.current = expected }
  const baseSrc = media ? provider.getUrl(media.id, media.type, media.season, media.episode) : null
  const src = baseSrc ? withResume(baseSrc, provider.id, startAt.current) : null

  const command = useCallback((c: 'play' | 'pause' | 'seek', value?: number) => {
    const cmd = playerCommand(provider.id, c, value)
    if (cmd && iframeRef.current?.contentWindow) {
      suppressUntil.current = Date.now() + 1800
      iframeRef.current.contentWindow.postMessage(cmd.message, cmd.targetOrigin)
    }
  }, [provider.id])

  // Apply what someone else did (Apollo can be commanded directly).
  useEffect(() => {
    if (!playback || !playback.actionId || handled.current === playback.actionId) return
    handled.current = playback.actionId
    if (playback.actorId === selfRef.current || provider.id !== 'embedmaster') return
    const t = playback.currentTime
    // A seek makes the video buffer, so on play/pause only seek if this player is really off.
    const here = lastProgress.current
    const off = !here || Math.abs(here.t - t) > 2
    if (playback.action === 'seek') command('seek', t)
    else if (playback.action === 'pause') { command('pause'); if (off) command('seek', t) }
    else if (playback.action === 'play') {
      if (off) command('seek', t)
      command('play')
      // If the player ignored the resume, send it again a few times instead of waiting for a tap.
      const before = lastProgress.current?.t
      let tries = 0
      const retry = window.setInterval(() => {
        tries += 1
        const moved = lastProgress.current && before !== undefined && lastProgress.current.t > before + 0.3
        if (moved || tries > 3 || roomRef.current?.playback.playing === false) { window.clearInterval(retry); return }
        command('play')
      }, 2500)
    }
  }, [playback, provider.id, command])

  // Report what this player does to the room, and correct drift.
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (!originAllowed(provider.id, ev.origin)) return
      const u = parsePlayerMessage(provider.id, ev.data)
      if (!u) return
      const pos = u.positionSeconds
      if (u.kind === 'progress' && pos !== undefined) {
        const prev = lastProgress.current
        lastProgress.current = { t: pos, at: Date.now() }
        const pb = roomRef.current?.playback
        if (Date.now() < suppressUntil.current || !pb) return
        // A viewer cannot seek the room: pull them back. Only the host's jumps are sent on.
        if (prev && roomRef.current?.hostId !== selfRef.current && Math.abs(pos - (prev.t + (pb.playing ? (Date.now() - prev.at) / 1000 : 0))) > 4) {
          const want0 = pb.playing ? pb.currentTime + (Date.now() - pb.updatedAt) / 1000 : pb.currentTime
          if (provider.id === 'embedmaster') command('seek', want0)
          return
        }
        // The host jumped: tell the room.
        if (prev && Math.abs(pos - (prev.t + (pb.playing ? (Date.now() - prev.at) / 1000 : 0))) > 4) {
          emitAck('playback:seek', { currentTime: pos, actionId: actionId(), locallyApplied: true }).then(failed)
          return
        }
        // Gentle drift correction (Apollo only).
        const drift = roomRef.current?.driftToleranceSeconds ?? 2.5
        const want = pb.playing ? pb.currentTime + (Date.now() - pb.updatedAt) / 1000 : pb.currentTime
        if (provider.id === 'embedmaster' && pb.playing && Math.abs(pos - want) > Math.max(drift, 3)) command('seek', want)
        if (roomRef.current?.hostId === selfRef.current) emitAck('playback:timeline', { currentTime: pos, playing: pb.playing }, 3000)
        return
      }
      if (Date.now() < suppressUntil.current) return
      if (roomRef.current?.hostId !== selfRef.current) {
        // Only the host controls playback: put a viewer's own play/pause back in line with the room.
        const pb = roomRef.current?.playback
        if (pb && provider.id === 'embedmaster') {
          if (u.kind === 'pause' && pb.playing) command('play')
          else if (u.kind === 'play' && !pb.playing) command('pause')
        }
        return
      }
      if (u.kind === 'play') emitAck('playback:play', { actionId: actionId(), locallyApplied: true }).then(failed)
      else if (u.kind === 'pause') emitAck('playback:pause', { actionId: actionId(), locallyApplied: true }).then(failed)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider.id, command])

  // ---------- chat (lives in server memory, gone when the room closes)
  const [text, setText] = useState('')
  const chat = room?.messages ?? []
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [chat.length])
  const memberList = useMemo(() => (room?.participants ?? []).filter((p) => p.connected !== false), [room])
  const me = room?.participants.find((p) => p.id === selfId)
  const readyCount = memberList.filter((m) => m.ready).length
  const toggleReady = async () => { const r = await emitAck('ready:set', { ready: !me?.ready }); if (!r.ok) toast(r.error.message) }
  const react = (emoji: string) => { void emitAck('reaction:send', { emoji }) }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const t = text.trim().slice(0, room?.chatMaxMessageLength ?? 400)
    if (!t) return
    setText('')
    if (status !== 'live') { pendingChat.current.push(t); return }
    const res = await emitAck('chat:send', { text: t })
    if (!res.ok) { if (/not in a cowatch room|not in room/i.test(res.error.message)) { pendingChat.current.push(t); setReload((r) => r + 1) } else toast(res.error.message) }
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/room/${code}`); setCopied(true); toast('Invite link copied'); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ }
  }

  // Titles and posters come from TMDB, the room only stores ids.
  const info = useQuery({
    queryKey: ['room-media', media?.type, media?.id], enabled: !!media, staleTime: 3600_000,
    queryFn: async () => {
      if (media!.type === 'movie') { const m = await fetchMovie(media!.id); return { title: m.title, poster: m.poster_path } }
      const t = await fetchTv(media!.id); return { title: t.name, poster: t.poster_path }
    },
  })
  const view = media ? { ...media, title: info.data?.title ?? '…', poster: info.data?.poster ?? null } : null
  const list = syncProviders

  // ---------- title picker
  const [picking, setPicking] = useState(false)
  const [q, setQ] = useState('')
  const dq = useDebounced(q.trim(), 400)
  const results = useQuery({
    queryKey: ['room-search', dq], enabled: dq.length >= 2,
    queryFn: async () => {
      const [m, t, a] = await Promise.allSettled([searchMovies(dq), searchTv(dq), searchAnime(dq)])
      return [
        ...(m.status === 'fulfilled' ? toCards(m.value, 'movie') : []).slice(0, 6),
        ...(t.status === 'fulfilled' ? toCards(t.value, 'tv') : []).slice(0, 6),
        ...(a.status === 'fulfilled' ? a.value.map(animeToCard) : []).slice(0, 6),
      ]
    },
  })
  const setMedia = (m: CoMedia) => { if (!isHost) return toast('Only the host can change the title.'); emitAck('media:change', { media: m }).then(failed) }
  const choose = async (c: Card) => {
    setPicking(false); setQ('')
    if (c.type === 'mal') {
      // Anime rooms use the TMDB mapping so the app and the site play the same thing.
      try {
        const a = await fetchAnimeTmdb(c.id, 1)
        setMedia({ type: a.mediaType, id: a.tmdbId, ...(a.mediaType === 'tv' ? { season: a.season, episode: a.episode } : {}), providerId: providerId })
      } catch { toast('No stream source for that anime yet') }
      return
    }
    setMedia({ type: c.type, id: c.id, ...(c.type === 'tv' ? { season: 1, episode: 1 } : {}), providerId: providerId })
  }
  const step = (delta: number) => {
    if (!media || media.type === 'movie') return
    setMedia({ ...media, episode: Math.max(1, (media.episode ?? 1) + delta) })
  }
  const changeProvider = (id: string) => { if (media && isHost) emitAck('provider:change', { providerId: id }).then(failed) }


  if (code.length < 3) return <Empty icon="alert" title="That room code looks wrong" text="Room codes have 6 letters and numbers."><Link to="/rooms" className="text-accent">Back to rooms</Link></Empty>

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button onClick={leave} aria-label="Leave room" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 ring-1 ring-line hover:text-accent"><Icon name="left" /></button>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Room <span className="font-mono tracking-widest text-accent">{code}</span></h1>
          <p className="text-xs text-muted">
            {status === 'connecting' ? 'Connecting…' : status === 'reconnecting' ? 'Reconnecting…' : status === 'error' ? 'Connection lost' : `${memberList.length} watching`}
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          <Button variant="glass" size="sm" onClick={copy}><Icon name={copied ? 'check' : 'link'} size={15} /> {copied ? 'Link copied' : 'Copy invite link'}</Button>
          {isHost ? <Button size="sm" onClick={() => setPicking(true)}><Icon name="film" size={15} /> {media ? 'Change title' : 'Pick a title'}</Button> : null}
        </div>
      </div>

      {status === 'error' ? (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger ring-1 ring-danger/25">
          {errorText || 'Could not reach the room service.'}
          <Button size="sm" variant="glass" onClick={() => { setStatus('connecting'); setErrorText(''); setReload((r) => r + 1) }}>Reconnect</Button>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-black ring-1 ring-line">
            {src ? (
              <iframe key={`${src}|${provider.id}|${shield}`} ref={iframeRef} src={src} title={view?.title ?? 'Player'} className="absolute inset-0 h-full w-full border-0"
                allowFullScreen referrerPolicy="no-referrer" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" {...(sandboxFor(shield) ? { sandbox: sandboxFor(shield) } : {})} />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                {status === 'connecting' ? <Spinner /> : <>
                  <Icon name="film" size={30} className="text-muted" />
                  <p className="mt-3 text-sm text-muted">No title yet. Pick one and everyone in the room will see it.</p>
                </>}
              </div>
            )}
          </div>

          {view ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="mr-auto flex min-w-0 items-center gap-3">
                <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-surface-2"><PosterImage src={view?.poster ? img(view.poster, 'w185') : null} alt={view?.title ?? ''} className="h-full w-full" /></div>
                <div className="min-w-0">
                  <p className="line-clamp-1 font-medium">{view?.title}</p>
                  <p className="text-xs text-muted">{view.type === 'tv' ? `Season ${view.season} · ` : ''}{view.type !== 'movie' ? `Episode ${view.episode}` : 'Movie'}</p>
                </div>
              </div>
              {view.type !== 'movie' && isHost ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="glass" onClick={() => step(-1)} disabled={(view.episode ?? 1) <= 1}><Icon name="left" size={15} /> Prev</Button>
                  <Button size="sm" variant="glass" onClick={() => step(1)}>Next <Icon name="right" size={15} /></Button>
                </div>
              ) : null}
              <Link to={watchPath(view.type, view.id, view.season, view.episode)} className="text-xs text-muted hover:text-accent">Open in player</Link>
            </div>
          ) : null}

          {media && !isHost ? <p className="mt-4 text-xs text-muted">The host controls play, pause, seeking and the title.</p> : null}
          {media && provider.id !== 'embedmaster' ? <p className="mt-3 rounded-xl bg-surface-2 px-4 py-3 text-xs text-muted ring-1 ring-line">This room is on {provider.name}. The website cannot keep that server in sync. Use the Android app, or ask the host to switch to Apollo.</p> : null}
          {media ? (
            <div className="mt-5">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-faint">Server</p>
              <div className="no-scrollbar flex gap-2 overflow-x-auto sm:flex-wrap">
                {list.map((p) => (
                  <button key={p.id} onClick={() => changeProvider(p.id)}
                    className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${p.id === provider.id ? 'bg-accent font-medium text-accent-ink' : 'bg-surface-2 text-muted ring-1 ring-line hover:text-ink'}`}>{p.name}</button>
                ))}
              </div>
              <button onClick={() => setShield(SHIELD_LEVELS[(SHIELD_LEVELS.indexOf(shield) + 1) % SHIELD_LEVELS.length])} className="chip mt-3 inline-flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${shield === 'off' ? 'bg-white/30' : 'bg-accent'}`} /> Shield: {SHIELD_LABEL[shield]}
              </button>
              <p className="mt-2.5 text-xs leading-relaxed text-faint">
                Watch rooms use Apollo, which keeps play, pause and seeking in sync for everyone, including the Android app.
              </p>
            </div>
          ) : null}
        </div>

        <aside className="relative flex h-[480px] flex-col overflow-hidden rounded-2xl bg-surface ring-1 ring-line lg:h-[calc(100vh-150px)] lg:max-h-[720px]">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <div className="flex -space-x-2">
              {memberList.slice(0, 6).map((m) => <span key={m.id} title={m.name} className="rounded-full ring-2 ring-surface"><Avatar id="amber" name={m.name} size={26} /></span>)}
            </div>
            <span className="ml-1 text-sm text-muted">{memberList.map((m) => m.name).slice(0, 3).join(', ')}{memberList.length > 3 ? ` +${memberList.length - 3}` : ''}</span>
          </div>
          <div className="thin-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {chat.length === 0 ? <p className="py-10 text-center text-sm text-faint">No messages yet. Say hi.</p> : chat.map((m) => (
              <div key={m.id} className="flex gap-2.5">
                <Avatar id="amber" name={m.senderName} size={26} />
                <div className="min-w-0">
                  <p className="text-xs"><span className="font-medium text-ink">{m.senderName}</span> <span className="text-faint">{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></p>
                  <p className="break-words text-sm leading-relaxed text-ink/85">{m.text}</p>
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-28 top-16 overflow-hidden" aria-hidden>
            {floats.map((f) => (
              <span key={f.id} className="float-react absolute bottom-0 text-3xl" style={{ left: `${f.left}%` }} title={f.name}>{f.emoji}</span>
            ))}
          </div>
          <div className="flex items-center gap-1.5 border-t border-line px-3 pt-3">
            {['😂', '😮', '😢', '❤️', '🔥', '👏'].map((e) => (
              <button key={e} type="button" onClick={() => react(e)} aria-label={`React ${e}`} className="rounded-full px-2 py-1 text-lg transition hover:bg-white/10 active:scale-90">{e}</button>
            ))}
            <button type="button" onClick={toggleReady} aria-pressed={!!me?.ready} className="chip ml-auto text-xs">
              {me?.ready ? 'Ready ✓' : 'I’m ready'}{memberList.length > 1 ? <span className="ml-1.5 opacity-60">{readyCount}/{memberList.length}</span> : null}
            </button>
          </div>
          <form onSubmit={submit} className="flex gap-2 p-3">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder="Message the room" aria-label="Message"
              className="h-10 min-w-0 flex-1 rounded-full bg-surface-2 px-4 text-sm outline-none ring-1 ring-line focus:ring-accent/60" />
            <button type="submit" aria-label="Send" disabled={!text.trim()}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-ink disabled:opacity-40"><Icon name="send" size={17} /></button>
          </form>
        </aside>
      </div>

      {picking ? (
        <div className="fade fixed inset-0 z-[60] flex items-start justify-center bg-black/80 p-4 pt-[10vh]" onClick={() => setPicking(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-surface ring-1 ring-line" onClick={(e) => e.stopPropagation()}>
            <label className="flex h-14 items-center gap-3 border-b border-line px-4">
              <Icon name="search" className="text-muted" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search movies, series, anime" className="w-full bg-transparent outline-none placeholder:text-faint" />
              <button type="button" aria-label="Close" onClick={() => setPicking(false)} className="text-muted hover:text-ink"><Icon name="x" size={18} /></button>
            </label>
            <div className="thin-scroll max-h-[55vh] overflow-y-auto p-2">
              {dq.length < 2 ? <p className="px-3 py-8 text-center text-sm text-faint">Type at least 2 letters.</p> :
                results.isLoading ? <div className="flex justify-center py-8"><Spinner /></div> :
                (results.data ?? []).length === 0 ? <p className="px-3 py-8 text-center text-sm text-muted">No results.</p> :
                results.data!.map((c) => (
                  <button key={`${c.type}-${c.id}`} onClick={() => choose(c)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-surface-2">
                    <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-surface-2"><PosterImage src={c.poster} alt={c.title} className="h-full w-full" /></div>
                    <div className="min-w-0"><p className="line-clamp-1 text-sm font-medium">{c.title}</p><p className="text-xs text-muted">{[c.type === 'movie' ? 'Movie' : c.type === 'tv' ? 'Series' : 'Anime', c.year].filter(Boolean).join(' · ')}</p></div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
