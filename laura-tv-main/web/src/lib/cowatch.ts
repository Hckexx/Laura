import type { Socket } from 'socket.io-client'
import { COWATCH_URL } from './config'

/** Same room server and protocol as the LauraTV Android app, so one code works everywhere. */

export interface CoParticipant { id: string; name: string; connected: boolean; ready?: boolean }
export interface CoMedia { type: 'movie' | 'tv'; id: number; season?: number; episode?: number; providerId: string }
export interface CoPlayback { playing: boolean; currentTime: number; updatedAt: number; action?: string; actionId?: string; actorId?: string }
export interface CoMessage { id: string; senderId: string; senderName: string; text: string; timestamp: number }
export interface CoRoom {
  code: string; hostId: string; participants: CoParticipant[]; media: CoMedia | null; playback: CoPlayback
  messages: CoMessage[]; chatMaxMessageLength: number; syncIntervalMs: number; driftToleranceSeconds: number
}
export type CoResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: { code: string; message: string } }
export type JoinPayload = { room: CoRoom; participantId: string; reconnectToken: string }

let socket: Promise<Socket> | null = null
/** socket.io is only downloaded when someone opens watch rooms. */
export function getSocket(): Promise<Socket> {
  socket ??= import('socket.io-client').then(({ io }) => io(COWATCH_URL, { autoConnect: true, transports: ['websocket', 'polling'] }))
  return socket
}

export async function emitAck<T extends object = object>(event: string, payload: object = {}, timeoutMs = 45000): Promise<CoResult<T>> {
  const s = await getSocket()
  if (!s.connected) s.connect()
  try {
    return (await s.timeout(timeoutMs).emitWithAck(event, payload)) as CoResult<T>
  } catch {
    return { ok: false, error: { code: 'TIMEOUT', message: 'The watch-together server is waking up. Give it a few seconds and try again.' } }
  }
}

const key = (code: string) => `lauratv.cowatch.${code.toLowerCase()}`
export type Identity = { participantId: string; reconnectToken: string; displayName: string }
export function loadIdentity(code: string): Identity | null {
  try { return JSON.parse(localStorage.getItem(key(code)) ?? 'null') } catch { return null }
}
export function saveIdentity(code: string, id: Identity) { try { localStorage.setItem(key(code), JSON.stringify(id)) } catch { /* ignore */ } }
export function clearIdentity(code: string) { try { localStorage.removeItem(key(code)) } catch { /* ignore */ } }

/** Room locator: accepts a code, a slug, or a pasted invite link. */
export const normalizeLocator = (s: string) =>
  s.trim().replace(/^https?:\/\/[^/]+\//, '').replace(/^\//, '').replace(/^(join|room)\//, '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40)

export const SYNC_SERVERS = ['embedmaster']

/** Wakes the free-tier server while the user is still choosing a name or code. */
export function wakeServer() { try { fetch(`${COWATCH_URL}/health`).catch(() => {}) } catch { /* ignore */ } }

/** The server stamps playback with its own clock. Re-stamp with this device's clock on arrival so a skewed clock cannot shift playback. */
export function localizeRoom(r: CoRoom): CoRoom {
  return r.playback ? { ...r, playback: { ...r.playback, updatedAt: Date.now() } } : r
}
