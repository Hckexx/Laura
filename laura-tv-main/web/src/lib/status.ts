import { useSyncExternalStore } from 'react'

/** Whether the media server is slow to answer (Render's free tier sleeps and takes ~30s to wake). */
type State = { waking: boolean; ready: boolean; failed: boolean; online: boolean }
let state: State = { waking: false, ready: false, failed: false, online: typeof navigator === 'undefined' ? true : navigator.onLine }
const listeners = new Set<() => void>()
let readyTimer: ReturnType<typeof setTimeout> | undefined

function set(patch: Partial<State>) {
  const next = { ...state, ...patch }
  if (next.waking === state.waking && next.failed === state.failed && next.online === state.online && next.ready === state.ready) return
  state = next
  listeners.forEach((l) => l())
}

export const serverStatus = {
  /** true while a request has been slow for a few seconds; going back to false shows a short "ready" confirmation. */
  waking(v: boolean) {
    const was = state.waking
    set({ waking: v, ...(v ? { failed: false, ready: false } : {}) })
    if (was && !v && !state.failed) {
      set({ ready: true })
      clearTimeout(readyTimer)
      readyTimer = setTimeout(() => set({ ready: false }), 3200)
    }
  },
  failed: (v: boolean) => set({ failed: v, ...(v ? { waking: false, ready: false } : {}) }),
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => set({ online: true }))
  window.addEventListener('offline', () => set({ online: false }))
}

export function useServerStatus() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l) } },
    () => state,
    () => state,
  )
}
