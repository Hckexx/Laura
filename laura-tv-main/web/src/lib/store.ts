import { useSyncExternalStore } from 'react'

/** Tiny localStorage-backed store with change notifications (same tab and other tabs). */
export function createStore<T>(key: string, fallback: T, sanitize?: (raw: unknown) => T) {
  let cache: T | undefined
  let raw: string | null | undefined
  const listeners = new Set<() => void>()

  const read = (): T => {
    let text: string | null = null
    try { text = localStorage.getItem(key) } catch { /* private mode */ }
    if (cache !== undefined && text === raw) return cache
    raw = text
    let value: T = fallback
    if (text) {
      try {
        const parsed = JSON.parse(text)
        value = sanitize ? sanitize(parsed) : (parsed as T)
      } catch { value = fallback }
    }
    cache = value
    return value
  }

  const emit = () => listeners.forEach((l) => l())

  const write = (value: T) => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* quota/private mode */ }
    raw = undefined // force re-read so cache and storage agree
    cache = undefined
    emit()
  }

  const subscribe = (l: () => void) => {
    listeners.add(l)
    const onStorage = (e: StorageEvent) => { if (e.key === key) { raw = undefined; cache = undefined; l() } }
    window.addEventListener('storage', onStorage)
    return () => { listeners.delete(l); window.removeEventListener('storage', onStorage) }
  }

  return {
    get: read,
    set: write,
    update: (fn: (current: T) => T) => write(fn(read())),
    use: () => useSyncExternalStore(subscribe, read, () => fallback),
  }
}
