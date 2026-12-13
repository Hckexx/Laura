import { createStore } from './store'
import type { ProviderId } from './types'

/**
 * "Shield" = the iframe sandbox around a player. It blocks pop-ups and redirects (most ads), but some players
 * detect a sandbox and refuse to start. Three levels, remembered per server:
 *  - strict:  no pop-ups, no modals. Best against ads.
 *  - balanced: also allows dialogs and orientation lock (some players check for them), still no pop-ups.
 *  - relaxed: lets the player open a pop-up/modal (some players check for that), but pop-ups stay sandboxed
 *             and the player still cannot redirect this page.
 *  - off:     no sandbox at all.
 */
export type ShieldLevel = 'strict' | 'balanced' | 'relaxed' | 'off'
export const SHIELD_LEVELS: ShieldLevel[] = ['strict', 'balanced', 'relaxed', 'off']
export const SHIELD_LABEL: Record<ShieldLevel, string> = { strict: 'Strict', balanced: 'Balanced', relaxed: 'Relaxed', off: 'Off' }

const BASE = 'allow-scripts allow-same-origin allow-forms allow-presentation allow-pointer-lock'
export const SHIELD_SANDBOX = BASE
export const sandboxFor = (level: ShieldLevel): string | undefined =>
  level === 'strict' ? BASE
  : level === 'balanced' ? `${BASE} allow-modals allow-orientation-lock`
  : level === 'relaxed' ? `${BASE} allow-modals allow-orientation-lock allow-popups`
  : undefined

const store = createStore<Partial<Record<ProviderId, ShieldLevel | boolean>>>('lauratv.shield', {}, (r) =>
  r && typeof r === 'object' ? (r as Partial<Record<ProviderId, ShieldLevel | boolean>>) : {})

/** Poseidon cannot run sandboxed; Iris checks for a sandbox, so it starts balanced. */
const defaultFor = (id: ProviderId): ShieldLevel => (id === 'poseidon' ? 'off' : id === 'iris' ? 'balanced' : 'strict')

export function useShield(id: ProviderId): [ShieldLevel, (level: ShieldLevel) => void] {
  const map = store.use()
  const raw = map[id]
  // older versions saved true/false
  const level: ShieldLevel = raw === true ? 'strict' : raw === false ? 'off' : raw === 'strict' || raw === 'balanced' || raw === 'relaxed' || raw === 'off' ? raw : defaultFor(id)
  return [level, (v: ShieldLevel) => store.update((m) => ({ ...m, [id]: v }))]
}
