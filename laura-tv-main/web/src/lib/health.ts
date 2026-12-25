import { useSyncExternalStore } from 'react'
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'
import { deviceId } from './cloud'

/**
 * Shared server health. Every LauraTV app tells the database "this server loaded in 900 ms" or "this server failed",
 * and everyone reads the summary of the last few hours. A server failing for several people at once moves to the end of the list.
 * Only the server name, result, load time and a random install id are sent.
 */
type Row = { server: string; total: number; devices: number; ok_rate: number; p50_ms: number | null }
let summary: Record<string, Row> = {}
const summaryListeners = new Set<() => void>()
let summaryVersion = 0

async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T | null> {
  if (!hasSupabase) return null
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    })
    return res.ok ? ((await res.json()) as T) : null
  } catch { return null }
}

async function refresh() {
  const rows = await rpc<Row[]>('health_summary', { p_hours: 6 })
  if (!Array.isArray(rows)) return
  summary = Object.fromEntries(rows.map((r) => [r.server, r]))
  summaryVersion++
  try { localStorage.setItem('lauratv.health', JSON.stringify(summary)) } catch { /* ignore */ }
  summaryListeners.forEach((l) => l())
}

export function startHealth(): () => void {
  try { const raw = localStorage.getItem('lauratv.health'); if (raw && !Object.keys(summary).length) summary = JSON.parse(raw) } catch { /* ignore */ }
  void refresh()
  const t = setInterval(() => void refresh(), 10 * 60_000)
  return () => clearInterval(t)
}

export const isServerUnhealthy = (id: string): boolean => {
  const r = summary[id]
  return !!r && r.total >= 6 && r.devices >= 3 && Number(r.ok_rate) < 0.4
}

/** Healthy servers first (their order is kept), failing ones last. Never empties the list. */
export function orderByHealth<T extends { id: string }>(list: T[]): T[] {
  const good = list.filter((p) => !isServerUnhealthy(p.id))
  const bad = list.filter((p) => isServerUnhealthy(p.id))
  return good.length ? [...good, ...bad] : list
}
/** Re-renders when a new health summary arrives (use only where a re-order is harmless). */
export const useHealthVersion = () =>
  useSyncExternalStore((l) => { summaryListeners.add(l); return () => { summaryListeners.delete(l) } }, () => summaryVersion, () => 0)

const lastReport = new Map<string, number>()
export function reportServer(id: string, ok: boolean, ms?: number) {
  const k = `${id}:${ok}`
  const now = Date.now()
  if ((lastReport.get(k) ?? 0) > now - 60_000) return
  lastReport.set(k, now)
  void rpc('health_report', { p_device: deviceId(), p_platform: 'web', p_server: id, p_ok: ok, p_ms: ok && ms ? Math.round(ms) : null })
}

// ---- "Switch servers automatically when one fails"
const AUTO_KEY = 'lauratv.autoswitch'
const autoListeners = new Set<() => void>()
export const getAutoSwitch = (): boolean => { try { return localStorage.getItem(AUTO_KEY) === '1' } catch { return false } }
export function setAutoSwitch(on: boolean) { try { localStorage.setItem(AUTO_KEY, on ? '1' : '0') } catch { /* ignore */ } autoListeners.forEach((l) => l()) }
export const useAutoSwitch = () =>
  useSyncExternalStore((l) => { autoListeners.add(l); return () => { autoListeners.delete(l) } }, getAutoSwitch, () => false)

/** "Report a problem" from the player: shows up in LauraAdmin > Reports. */
export async function sendRemoteReport(r: { title: string; subtitle?: string; mediaType: string; mediaId: number; server: string; reason: string; message?: string }): Promise<boolean> {
  const { APP_VERSION_CODE } = await import('./config')
  const out = await rpc<unknown>('app_report', {
    p_device: deviceId(), p_platform: 'web', p_version: APP_VERSION_CODE, p_title: r.title.slice(0, 160), p_subtitle: (r.subtitle ?? '').slice(0, 80),
    p_media_type: r.mediaType, p_media_id: String(r.mediaId), p_server: r.server, p_reason: r.reason, p_message: (r.message ?? '').slice(0, 300),
  })
  return out !== null
}
