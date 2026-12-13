import type { ProviderId } from './types'

export type PlaybackUpdate = {
  kind: 'play' | 'pause' | 'progress' | 'ended' | 'ready'
  positionSeconds?: number
  durationSeconds?: number
}

/** Hostnames each player's messages must come from. Anything else is ignored. */
export const playerHosts: Record<ProviderId, string[]> = {
  vidbolt: ['vidbolt.pro'],
  embedmaster: ['embdmstrplayer.com', 'embedmaster.link'],
  vidlink: ['vidlink.pro'],
  poseidon: ['vidking.net', 'www.vidking.net'],
  zeus: ['vidsrc.sbs'],
  hades: ['vidnest.fun'],
  cinesrc: ['cinesrc.st'],
  bingeapi: ['bingeapi.st'],
  iris: ['vidly.pro', 'www.vidly.pro'],
}

const resumeParam: Partial<Record<ProviderId, string>> = {
  vidbolt: 'startAt', vidlink: 'startAt', poseidon: 'progress', zeus: 't', hades: 'startAt', cinesrc: 't', iris: 't',
}

const secs = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined)
const parse = (v: unknown): unknown => {
  if (typeof v !== 'string') return v
  try { return JSON.parse(v) } catch { return v }
}
const metrics = (o: Record<string, unknown>) => {
  const p = secs(o.currentTime)
  const d = secs(o.duration)
  return { ...(p !== undefined ? { positionSeconds: p } : {}), ...(d !== undefined && d > 0 ? { durationSeconds: d } : {}) }
}

export function originAllowed(provider: ProviderId, origin: string): boolean {
  try {
    return playerHosts[provider].includes(new URL(origin).hostname)
  } catch {
    return false
  }
}

/** Turns a player's postMessage into a normalised update. The caller must check the origin first. */
export function parsePlayerMessage(provider: ProviderId, rawData: unknown): PlaybackUpdate | null {
  const decoded = parse(rawData)
  if (!decoded || typeof decoded !== 'object') return null
  const m = decoded as Record<string, unknown>

  if (provider === 'cinesrc') {
    const x = metrics(m)
    switch (m.type) {
      case 'cinesrc:ready': return { kind: 'ready' }
      case 'cinesrc:play': return { kind: 'play', ...x }
      case 'cinesrc:pause': return { kind: 'pause', ...x }
      case 'cinesrc:ended': return { kind: 'ended', ...x }
      case 'cinesrc:timeupdate':
      case 'cinesrc:seeked': return { kind: 'progress', ...x }
      case 'cinesrc:loadedmetadata': {
        const d = secs(m.duration)
        return d && d > 0 ? { kind: 'progress', durationSeconds: d } : null
      }
      default: return null
    }
  }
  if (provider === 'vidbolt') {
    const t = secs(m.time)
    const d = secs(m.duration)
    const tm = t !== undefined ? { positionSeconds: t } : {}
    const dm = d !== undefined && d > 0 ? { durationSeconds: d } : {}
    switch (m.type) {
      case 'ready': return { kind: 'ready' }
      case 'play': return { kind: 'play', ...tm }
      case 'pause': return { kind: 'pause', ...tm }
      case 'ended': return { kind: 'ended', ...tm }
      case 'timeupdate': return { kind: 'progress', ...tm, ...dm }
      case 'durationchange': return { kind: 'progress', ...dm }
      default: return null
    }
  }
  if (provider === 'embedmaster' && m.source === 'embedmaster_player') {
    const info = m.info && typeof m.info === 'object' ? (m.info as Record<string, unknown>) : {}
    if (m.event === 'play') return { kind: 'play', ...metrics(info) }
    if (m.event === 'pause') return { kind: 'pause', ...metrics(info) }
    if (m.event === 'ended') return { kind: 'ended', ...metrics(info) }
    if (m.event === 'time' || m.event === 'seek') return { kind: 'progress', ...metrics(info) }
    return null
  }
  // VidLink-style envelope: PLAYER_EVENT or the payload directly.
  const payload = m.type === 'PLAYER_EVENT' ? m.data : m
  if (!payload || typeof payload !== 'object') return null
  const d = payload as Record<string, unknown>
  if (d.event === 'play') return { kind: 'play', ...metrics(d) }
  if (d.event === 'pause') return { kind: 'pause', ...metrics(d) }
  if (d.event === 'ended') return { kind: 'ended', ...metrics(d) }
  if (d.event === 'timeupdate' || d.event === 'seeked') return { kind: 'progress', ...metrics(d) }
  return null
}

export function withResume(url: string, provider: ProviderId, seconds?: number): string {
  const key = resumeParam[provider]
  if (!key || !seconds || seconds <= 1) return url
  return `${url}${url.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(seconds.toFixed(1))}`
}

/** Players that can be told to play/pause/seek from outside (used by watch rooms). */
export function playerCommand(provider: ProviderId, command: 'play' | 'pause' | 'seek', value?: number):
  { message: unknown; targetOrigin: string } | null {
  if (provider === 'embedmaster') {
    return { message: { source: 'embedmaster_player_command', command, ...(value !== undefined ? { value } : {}) }, targetOrigin: '*' }
  }
  return null
}
