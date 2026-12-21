import { useSyncExternalStore } from 'react'
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'
import { deviceId } from './cloud'
import { getHistory, myList, setHistory, type HistoryRecord, type SavedItem } from './library'
import { syncHooks } from './syncHooks'
import { providers } from './providers'
import type { WatchType } from './types'

/**
 * Sync code: the same 12-character code on phone, TV and website keeps Continue Watching and My List the same.
 * Newest change wins; removals travel as small "deleted" notes. Only titles, posters and positions are sent.
 * The data format is shared with the apps, so a record from the phone shows up here and the other way round.
 */
const KEY = 'lauratv.sync'
type Kind = 'cw' | 'list'
type Remote = { kind: Kind; key: string; data: any; deleted: boolean; updated: number }
type Stored = { code?: string; cursor?: string | null; pushedAt?: number; tombstones: Record<string, number>; lastSyncAt?: number }
export type SyncStatus = 'off' | 'idle' | 'syncing' | 'ok' | 'error'
export interface SyncView { code: string | null; status: SyncStatus; lastSyncAt: number | null; message: string }

const read = (): Stored => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (p && typeof p === 'object') return { tombstones: {}, ...p, tombstones: p.tombstones && typeof p.tombstones === 'object' ? p.tombstones : {} }
  } catch { /* ignore */ }
  return { tombstones: {} }
}
let stored: Stored = read()
let status: SyncStatus = stored.code ? 'idle' : 'off'
let message = ''
let view: SyncView = { code: stored.code ?? null, status, lastSyncAt: stored.lastSyncAt ?? null, message }
const listeners = new Set<() => void>()
const appliedListeners = new Set<() => void>()
let running: Promise<void> | null = null
let timer: ReturnType<typeof setTimeout> | null = null

const emit = () => { view = { code: stored.code ?? null, status, lastSyncAt: stored.lastSyncAt ?? null, message }; listeners.forEach((l) => l()) }
const setStatus = (s: SyncStatus, m = '') => { status = s; message = m; emit() }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(stored)) } catch { /* ignore */ } }

export const formatSyncCode = (code: string) => code.replace(/(.{4})(?=.)/g, '$1-')
export const cleanSyncCode = (input: string) => input.toUpperCase().replace(/[^A-Z0-9]/g, '')

async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  if (!hasSupabase) throw new Error('Sync is not set up on this site.')
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Server said ${res.status}`)
  return (await res.json()) as T
}

// ---- web <-> shared format
const okType = (t: unknown): t is WatchType => t === 'movie' || t === 'tv' || t === 'mal'
const cwKey = (r: HistoryRecord) => `${r.mediaType}:${r.mediaId}`
const listKey = (r: SavedItem) => `${r.mediaType}:${r.mediaId}`
const toSharedCw = (r: HistoryRecord) => ({
  mediaId: r.mediaId, mediaType: r.mediaType, title: r.title, posterPath: r.poster, season: r.season, episode: r.episode,
  episodeName: r.episodeName, providerId: r.providerId, positionSeconds: r.positionSeconds, durationSeconds: r.durationSeconds, updatedAt: r.updatedAt,
})
const toSharedList = (r: SavedItem) => ({
  id: r.mediaId, mediaType: r.mediaType, title: r.title, posterPath: r.poster, year: r.year, addedAt: new Date(r.addedAt).toISOString(),
})

function applyRemote(items: Remote[]): boolean {
  if (!items.length) return false
  let cw = getHistory()
  let list = myList.get()
  const known = new Set<string>(providers.map((p) => p.id))
  const fallback = providers[0].id
  let changed = false
  for (const it of items) {
    const tomb = stored.tombstones[`${it.kind}:${it.key}`]
    if (tomb !== undefined && tomb >= it.updated) continue
    if (it.kind === 'cw') {
      const existing = cw.find((r) => cwKey(r) === it.key)
      if (it.deleted) { if (existing && existing.updatedAt <= it.updated) { cw = cw.filter((r) => cwKey(r) !== it.key); changed = true } continue }
      const d = it.data
      if (!d || typeof d.mediaId !== 'number' || !okType(d.mediaType) || typeof d.title !== 'string') continue
      if (existing && existing.updatedAt >= it.updated) continue
      const rec: HistoryRecord = {
        mediaId: d.mediaId, mediaType: d.mediaType, title: d.title, poster: typeof d.posterPath === 'string' ? d.posterPath : null,
        season: typeof d.season === 'number' ? d.season : undefined, episode: typeof d.episode === 'number' ? d.episode : undefined,
        episodeName: typeof d.episodeName === 'string' ? d.episodeName : undefined,
        providerId: (known.has(d.providerId) ? d.providerId : fallback) as HistoryRecord['providerId'],
        positionSeconds: typeof d.positionSeconds === 'number' ? d.positionSeconds : undefined,
        durationSeconds: typeof d.durationSeconds === 'number' ? d.durationSeconds : undefined, updatedAt: it.updated,
      }
      cw = [rec, ...cw.filter((r) => cwKey(r) !== it.key)]
      changed = true
    } else {
      const existing = list.find((r) => listKey(r) === it.key)
      if (it.deleted) { if (existing && existing.addedAt <= it.updated) { list = list.filter((r) => listKey(r) !== it.key); changed = true } continue }
      const d = it.data
      if (!d || typeof d.id !== 'number' || !okType(d.mediaType) || typeof d.title !== 'string') continue
      if (existing) continue
      list = [{ mediaId: d.id, mediaType: d.mediaType, title: d.title, poster: typeof d.posterPath === 'string' ? d.posterPath : null, year: typeof d.year === 'string' ? d.year : undefined, addedAt: Date.parse(d.addedAt) || it.updated }, ...list].slice(0, 300)
      changed = true
    }
  }
  if (!changed) return false
  setHistory(cw.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 40))
  myList.set(list)
  return true
}

function localChanges(): Remote[] {
  const since = stored.pushedAt ?? 0
  const out: Remote[] = []
  for (const r of getHistory()) if (r.updatedAt > since) out.push({ kind: 'cw', key: cwKey(r), data: toSharedCw(r), deleted: false, updated: r.updatedAt })
  for (const r of myList.get()) if (r.addedAt > since || since === 0) out.push({ kind: 'list', key: listKey(r), data: toSharedList(r), deleted: false, updated: r.addedAt || 1 })
  for (const [k, ts] of Object.entries(stored.tombstones)) {
    const i = k.indexOf(':')
    out.push({ kind: k.slice(0, i) as Kind, key: k.slice(i + 1), data: null, deleted: true, updated: ts })
  }
  return out
}

async function runSync(): Promise<void> {
  const code = stored.code
  if (!code) return
  setStatus('syncing')
  try {
    const pulled = await rpc<{ ok: boolean; cursor?: string; items?: Remote[] }>('sync_pull', { p_code: code, p_since: stored.cursor ?? null })
    if (!pulled.ok) throw new Error('This code was not found. Check it and try again.')
    const applied = applyRemote(pulled.items ?? [])
    const changes = localChanges()
    const sentAt = Date.now()
    for (let i = 0; i < changes.length; i += 100) {
      const r = await rpc<number>('sync_push', { p_code: code, p_items: changes.slice(i, i + 100) })
      if (typeof r === 'number' && r < 0) throw new Error('The server did not accept the update.')
    }
    stored = { ...stored, cursor: pulled.cursor ?? stored.cursor ?? null, pushedAt: sentAt, tombstones: {}, lastSyncAt: Date.now() }
    save()
    setStatus('ok')
    if (applied) appliedListeners.forEach((l) => l())
  } catch (e) {
    setStatus('error', e instanceof Error ? e.message : 'Sync failed.')
  }
}

export function syncNow(): Promise<void> {
  if (!running) running = runSync().finally(() => { running = null })
  return running
}
const schedule = () => { if (!stored.code) return; if (timer) clearTimeout(timer); timer = setTimeout(() => void syncNow(), 4000) }
syncHooks.changed = schedule
syncHooks.deleted = (kind, key) => { if (!stored.code) return; stored.tombstones[`${kind}:${key}`] = Date.now(); save(); schedule() }

export async function createSyncCode(): Promise<string> {
  const code = await rpc<string | null>('sync_create', { p_device: deviceId() })
  if (!code) throw new Error('Too many new codes today. Try again tomorrow, or enter an existing code.')
  stored = { code, cursor: null, pushedAt: 0, tombstones: {} }
  save(); setStatus('idle')
  await syncNow()
  return code
}
export async function joinSyncCode(input: string): Promise<void> {
  const code = cleanSyncCode(input)
  if (code.length !== 12) throw new Error('A sync code has 12 letters and numbers.')
  if (!(await rpc<boolean>('sync_join', { p_code: code }))) throw new Error('This code was not found. Check it and try again.')
  stored = { code, cursor: null, pushedAt: 0, tombstones: {} }
  save(); setStatus('idle')
  await syncNow()
}
export function leaveSync() { stored = { tombstones: {} }; save(); setStatus('off') }

/** Call once at startup: syncs now, every few minutes and when the tab becomes visible again. */
export function startSync(): () => void {
  void syncNow()
  const t = setInterval(() => void syncNow(), 5 * 60_000)
  const onVis = () => { if (document.visibilityState === 'visible') void syncNow() }
  document.addEventListener('visibilitychange', onVis)
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis) }
}
export const onSyncApplied = (cb: () => void) => { appliedListeners.add(cb); return () => { appliedListeners.delete(cb) } }
export function useSync(): SyncView {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => view, () => view)
}
