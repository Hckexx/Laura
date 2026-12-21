import { createStore } from './store'
import type { ProviderId, WatchType } from './types'
import { syncHooks } from './syncHooks'

// ---------- Continue watching (one record per title)
export interface HistoryRecord {
  mediaId: number
  mediaType: WatchType
  title: string
  /** TMDB path for movies/TV, a full URL for anime. */
  poster: string | null
  season?: number
  episode?: number
  episodeName?: string
  providerId: ProviderId
  positionSeconds?: number
  durationSeconds?: number
  updatedAt: number
}

const keyOf = (r: Pick<HistoryRecord, 'mediaType' | 'mediaId'>) => `${r.mediaType}:${r.mediaId}`
const MAX_HISTORY = 40

const historyStore = createStore<HistoryRecord[]>('lauratv.history', [], (raw) =>
  Array.isArray(raw)
    ? raw.filter((r) => r && typeof r.mediaId === 'number' && ['movie', 'tv', 'mal'].includes(r.mediaType))
    : [],
)

export const useHistory = historyStore.use
export const getHistory = historyStore.get
export const setHistory = historyStore.set

export function upsertHistory(record: HistoryRecord) {
  historyStore.update((list) => [record, ...list.filter((r) => keyOf(r) !== keyOf(record))].slice(0, MAX_HISTORY))
  syncHooks.changed()
}
export const removeHistory = (type: WatchType, id: number) => {
  historyStore.update((list) => list.filter((r) => keyOf(r) !== `${type}:${id}`))
  syncHooks.deleted('cw', `${type}:${id}`)
}
export const clearHistory = () => historyStore.set([])
export const historyFor = (type: WatchType, id: number) => historyStore.get().find((r) => keyOf(r) === `${type}:${id}`)

export const isFinished = (r: HistoryRecord) =>
  !!r.durationSeconds && !!r.positionSeconds && r.positionSeconds / r.durationSeconds > 0.92

/** Anime moves on to the next episode; movies and shows simply leave the row. */
export function markWatched(r: HistoryRecord) {
  if (r.mediaType === 'mal' && r.episode !== undefined) {
    const { positionSeconds: _p, durationSeconds: _d, episodeName: _n, ...rest } = r
    upsertHistory({ ...rest, episode: r.episode + 1, updatedAt: Date.now() })
  } else {
    removeHistory(r.mediaType, r.mediaId)
  }
}

// ---------- My List and Watch later
export interface SavedItem {
  mediaId: number
  mediaType: WatchType
  title: string
  poster: string | null
  year?: string
  addedAt: number
}

const sanitizeSaved = (raw: unknown): SavedItem[] =>
  Array.isArray(raw) ? raw.filter((r) => r && typeof r.mediaId === 'number' && ['movie', 'tv', 'mal'].includes(r.mediaType)) : []

function createSavedList(key: string) {
  const store = createStore<SavedItem[]>(key, [], sanitizeSaved)
  const same = (a: SavedItem, b: Pick<SavedItem, 'mediaId' | 'mediaType'>) => a.mediaId === b.mediaId && a.mediaType === b.mediaType
  const syncs = key === 'lauratv.mylist'
  return {
    use: store.use,
    get: store.get,
    set: store.set,
    has: (type: WatchType, id: number) => store.get().some((i) => same(i, { mediaId: id, mediaType: type })),
    toggle: (item: Omit<SavedItem, 'addedAt'>) => {
      const had = store.get().some((i) => same(i, item))
      store.update((list) =>
        list.some((i) => same(i, item)) ? list.filter((i) => !same(i, item)) : [{ ...item, addedAt: Date.now() }, ...list].slice(0, 300),
      )
      if (syncs) { if (had) syncHooks.deleted('list', `${item.mediaType}:${item.mediaId}`); else syncHooks.changed() }
    },
    remove: (type: WatchType, id: number) => {
      store.update((l) => l.filter((i) => !same(i, { mediaId: id, mediaType: type })))
      if (syncs) syncHooks.deleted('list', `${type}:${id}`)
    },
    clear: () => store.set([]),
  }
}

export const myList = createSavedList('lauratv.mylist')
export const watchLater = createSavedList('lauratv.watchlater')

export const isSaved = (items: SavedItem[], type: WatchType, id: number) =>
  items.some((i) => i.mediaId === id && i.mediaType === type)

// ---------- Remembered server per title
const serverKey = (type: WatchType, id: number) => `lauratv.server.${type}.${id}`
export const getRememberedServer = (type: WatchType, id: number): ProviderId | null => {
  try { return (localStorage.getItem(serverKey(type, id)) as ProviderId) || null } catch { return null }
}
export const rememberServer = (type: WatchType, id: number, provider: ProviderId) => {
  try { localStorage.setItem(serverKey(type, id), provider) } catch { /* ignore */ }
}

const LAST_SERVER_KEY = 'lauratv.server.last-used.v2' // v2: resets everyone to the new default order (Selene first) once
export const getLastUsedServer = (): ProviderId | null => {
  try { return (localStorage.getItem(LAST_SERVER_KEY) as ProviderId) || null } catch { return null }
}
export const rememberLastUsedServer = (provider: ProviderId) => {
  try { localStorage.setItem(LAST_SERVER_KEY, provider) } catch { /* ignore */ }
}

// ---------- Recent searches
const recents = createStore<string[]>('lauratv.recents', [], (r) => (Array.isArray(r) ? r.filter((x) => typeof x === 'string') : []))
export const useRecentSearches = recents.use
export const addRecentSearch = (q: string) => {
  const t = q.trim()
  if (t.length < 2) return
  recents.update((l) => [t, ...l.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 8))
}
export const clearRecentSearches = () => recents.set([])

// ---------- Local profile
export interface Profile { name: string; avatar: string }
export const avatars = [
  { id: 'amber', bg: '#e5b869', fg: '#1a1408' },
  { id: 'clay', bg: '#c96f4a', fg: '#fff4ec' },
  { id: 'sage', bg: '#7fa88a', fg: '#0f1a13' },
  { id: 'sky', bg: '#6b9bd1', fg: '#0b1626' },
  { id: 'plum', bg: '#a07bb8', fg: '#1a0f22' },
  { id: 'rose', bg: '#d98aa0', fg: '#27101a' },
  { id: 'slate', bg: '#8b95a5', fg: '#10141a' },
  { id: 'sand', bg: '#cdbf9f', fg: '#1d180c' },
]
export const avatarById = (id: string) => avatars.find((a) => a.id === id) ?? avatars[0]

const profileStore = createStore<Profile>('lauratv.profile', { name: 'Guest', avatar: 'amber' }, (raw) => {
  const r = raw as Partial<Profile> | null
  return {
    name: typeof r?.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 24) : 'Guest',
    avatar: typeof r?.avatar === 'string' ? r.avatar : 'amber',
  }
})
export const useProfile = profileStore.use
export const getProfile = profileStore.get
export const saveProfile = (p: Profile) => profileStore.set({ name: p.name.trim().slice(0, 24) || 'Guest', avatar: p.avatar })
