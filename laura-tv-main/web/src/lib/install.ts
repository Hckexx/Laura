import { useSyncExternalStore } from 'react'

/**
 * "Add to Home Screen". Android/Chrome can show a real install prompt (we keep the event and fire it from a button).
 * iPhone/iPad Safari has no prompt, so we show the steps instead.
 */
interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallEvent | null = null
let version = 0
const listeners = new Set<() => void>()
const bump = () => { version += 1; listeners.forEach((l) => l()) }

let started = false
/** Call once at startup: the browser can fire "beforeinstallprompt" before React has mounted. */
export function initInstall() {
  if (started || typeof window === 'undefined') return
  started = true
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; bump() })
  window.addEventListener('appinstalled', () => { deferred = null; bump() })
}

const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent)
export const isIOS = () =>
  /iphone|ipad|ipod/i.test(ua()) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isAndroidDevice = () => /android/i.test(ua())
export const isStandalone = () => {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  } catch { return false }
}

export type InstallState = 'installed' | 'ios' | 'android' | 'other'
export interface InstallInfo {
  state: InstallState
  /** true when the browser gave us a real install prompt */
  canPrompt: boolean
  install: () => Promise<void>
}

const install = async () => {
  const e = deferred
  if (!e) return
  deferred = null
  bump()
  try { await e.prompt(); await e.userChoice } catch { /* ignore */ }
}

export function useInstall(): InstallInfo {
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => version, () => 0)
  const state: InstallState = isStandalone() ? 'installed' : isIOS() ? 'ios' : isAndroidDevice() ? 'android' : 'other'
  return { state, canPrompt: !!deferred, install }
}

const DISMISS_KEY = 'lauratv.install.dismissed'
const DISMISS_DAYS = 14
export const installDismissed = (): boolean => {
  try {
    const t = Number(localStorage.getItem(DISMISS_KEY) || 0)
    return !!t && Date.now() - t < DISMISS_DAYS * 86_400_000
  } catch { return false }
}
export const dismissInstall = () => { try { localStorage.setItem(DISMISS_KEY, String(Date.now())) } catch { /* ignore */ } }
