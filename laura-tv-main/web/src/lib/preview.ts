import { useSyncExternalStore } from 'react'

/** "Play trailers automatically" on movie and series pages. On by default, remembered on this device. */
const KEY = 'lauratv.preview'
const SOUND_KEY = 'lauratv.previewSound'
const listeners = new Set<() => void>()

export const getPreviewEnabled = (): boolean => { try { return localStorage.getItem(KEY) !== '0' } catch { return true } }
export function setPreviewEnabled(on: boolean) { try { localStorage.setItem(KEY, on ? '1' : '0') } catch { /* ignore */ } listeners.forEach((l) => l()) }
export const usePreviewEnabled = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, getPreviewEnabled, () => true)

export const getPreviewSound = (): boolean => { try { return localStorage.getItem(SOUND_KEY) === '1' } catch { return false } }
export function setPreviewSound(on: boolean) { try { localStorage.setItem(SOUND_KEY, on ? '1' : '0') } catch { /* ignore */ } }

/** No autoplay for people who asked for less motion or less data, or on a very slow connection. */
export function previewAllowed(): boolean {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
    const c = (navigator as any).connection
    if (c?.saveData) return false
    if (c?.effectiveType && /(^|-)2g$|3g/.test(c.effectiveType)) return false
  } catch { /* ignore */ }
  return true
}
