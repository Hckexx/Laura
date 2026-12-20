import { createStore } from './store'
import type { ProviderId } from './types'

/**
 * "Shield" = the iframe sandbox around a player. It blocks pop-ups and redirects (most ads).
 * A few players refuse to start inside a sandbox, so there is a switch:
 *  - on:  pop-ups and redirects are blocked. Dialogs and orientation lock still work, which players such as Iris check for.
 *  - off: no sandbox at all.
 * It is remembered per server.
 */
export type ShieldLevel = 'on' | 'off'
export const SHIELD_LEVELS: ShieldLevel[] = ['on', 'off']
export const SHIELD_LABEL: Record<ShieldLevel, string> = { on: 'On', off: 'Off' }

const BASE = 'allow-scripts allow-same-origin allow-forms allow-presentation allow-pointer-lock'
export const SHIELD_SANDBOX = `${BASE} allow-modals allow-orientation-lock`
export const sandboxFor = (level: ShieldLevel): string | undefined => (level === 'on' ? SHIELD_SANDBOX : undefined)

type Saved = Partial<Record<ProviderId, ShieldLevel | string | boolean>>
const store = createStore<Saved>('lauratv.shield', {}, (r) => (r && typeof r === 'object' ? (r as Saved) : {}))

/** Poseidon cannot run sandboxed, so its shield starts off. Every other server starts on. */
const defaultFor = (id: ProviderId): ShieldLevel => (id === 'poseidon' ? 'off' : 'on')

/**
 * Older versions saved strict / balanced / relaxed / off (and before that true / false).
 * strict, balanced and true become "on". relaxed and off (and false) become "off", because relaxed
 * was only ever chosen for players that needed pop-ups.
 */
const normalise = (raw: unknown, id: ProviderId): ShieldLevel => {
  if (raw === 'on' || raw === 'strict' || raw === 'balanced' || raw === true) return 'on'
  if (raw === 'off' || raw === 'relaxed' || raw === false) return 'off'
  return defaultFor(id)
}

export function useShield(id: ProviderId): [ShieldLevel, (level: ShieldLevel) => void] {
  const map = store.use()
  return [normalise(map[id], id), (v: ShieldLevel) => store.update((m) => ({ ...m, [id]: v }))]
}
