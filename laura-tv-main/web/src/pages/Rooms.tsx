import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { Button } from '../components/States'
import { emitAck, normalizeLocator, saveIdentity, wakeServer } from '../lib/cowatch'
import type { CoRoom } from '../lib/cowatch'
import { useProfile } from '../lib/library'
import { toast } from '../lib/toast'
import { useTitle } from '../lib/hooks'

export default function Rooms() {
  useTitle('Watch rooms')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const profile = useProfile()
  useEffect(() => { wakeServer() }, [])

  const type = params.get('type')
  const id = Number(params.get('id'))
  const initial = type && Number.isFinite(id) && id > 0
    ? { type, id, season: Number(params.get('s')) || undefined, episode: Number(params.get('e')) || undefined }
    : undefined

  const create = async () => {
    if (busy) return
    setBusy(true)
    const initialMedia = initial && (initial.type === 'movie' || initial.type === 'tv')
      ? { type: initial.type, id: initial.id, ...(initial.type === 'tv' ? { season: initial.season ?? 1, episode: initial.episode ?? 1 } : {}), providerId: 'embedmaster' }
      : undefined
    const res = await emitAck<{ room: CoRoom; participantId: string; reconnectToken: string }>('room:create', { displayName: profile.name, initialMedia })
    setBusy(false)
    if (!res.ok) { toast(res.error.message); return }
    saveIdentity(res.room.code, { participantId: res.participantId, reconnectToken: res.reconnectToken, displayName: profile.name })
    navigate(`/room/${res.room.code}`)
  }
  const join = (e: React.FormEvent) => { e.preventDefault(); if (code.length >= 3) navigate(`/room/${code}`) }

  return (
    <div className="relative mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="glow-top pointer-events-none absolute inset-x-0 top-0 -z-10 h-72" />
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/25"><Icon name="users" size={26} /></div>
        <h1 className="font-display text-4xl font-bold sm:text-5xl">Watch <span className="font-serif-i font-normal text-accent">together</span></h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          Start a room, share the code, and everyone sees the same title and chats in one place. Rooms work across the Android app and the website, and chat disappears when the room closes.
        </p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="lift flex flex-col rounded-2xl bg-surface p-6 ring-1 ring-line">
          <h2 className="font-display text-lg font-semibold">Start a room</h2>
          <p className="mt-1 flex-1 text-[13px] leading-relaxed text-muted">{initial ? 'The title you were watching will be loaded for everyone.' : 'You can pick a title once you are inside.'}</p>
          <Button className="mt-5 w-full" onClick={create} disabled={busy}><Icon name="plus" size={17} /> {busy ? 'Creating…' : 'Create room'}</Button>
        </div>

        <form onSubmit={join} className="lift rounded-2xl bg-surface p-6 ring-1 ring-line">
          <h2 className="font-display text-lg font-semibold">Join with a code</h2>
          <label className="relative mt-4 block cursor-text">
            <div className="grid grid-cols-6 gap-1.5" aria-hidden>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className={`flex h-12 items-center justify-center rounded-xl bg-surface-2 font-mono text-lg font-semibold ring-1 transition ${i === code.length ? 'ring-accent/70' : 'ring-line'}`}>{code[i] ?? ''}</div>
              ))}
            </div>
            <input value={code} onChange={(e) => setCode(normalizeLocator(e.target.value).slice(0, 6))} aria-label="Room code" autoCapitalize="characters" autoComplete="off" spellCheck={false}
              className="absolute inset-0 h-full w-full cursor-text opacity-0" />
          </label>
          <Button type="submit" variant="glass" className="mt-4 w-full" disabled={code.length < 3}>Join room</Button>
        </form>
      </div>

      <ol className="mt-10 grid gap-3 text-[13px] text-muted sm:grid-cols-3">
        {['Create a room and copy the invite link.', 'Friends open the link or enter the code.', 'Pick a title; playback and chat stay in sync.'].map((t, i) => (
          <li key={t} className="flex items-start gap-3 rounded-xl bg-surface/60 p-4 ring-1 ring-line">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent">{i + 1}</span>{t}
          </li>
        ))}
      </ol>
    </div>
  )
}
