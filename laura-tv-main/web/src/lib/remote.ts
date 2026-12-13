import { useQuery } from '@tanstack/react-query'
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'

/**
 * Settings you change from LauraAdmin (Supabase table `app_config`, rows `global` and `web`).
 * Anything missing or unreachable falls back to the defaults below, so the site never depends on this loading.
 */
export interface WebConfig {
  devtoolsGuard: boolean
  providers: { order: string[]; disabled: string[] }
}

export const DEFAULT_CONFIG: WebConfig = { devtoolsGuard: true, providers: { order: [], disabled: [] } }

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

export function parseConfig(rows: { key: string; value: unknown }[]): WebConfig {
  const merged: Record<string, unknown> = {}
  for (const k of ['global', 'web']) {
    const row = rows.find((r) => r.key === k)
    if (row && row.value && typeof row.value === 'object') Object.assign(merged, row.value)
  }
  const p = (merged.providers ?? {}) as { order?: unknown; disabled?: unknown }
  return {
    devtoolsGuard: merged.devtools_guard !== false,
    providers: { order: strings(p.order), disabled: strings(p.disabled) },
  }
}

export async function fetchRemoteConfig(signal?: AbortSignal): Promise<WebConfig> {
  if (!hasSupabase) return DEFAULT_CONFIG
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/app_config?select=key,value&key=in.(global,web)`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }, signal,
    })
    if (!res.ok) return DEFAULT_CONFIG
    const rows = await res.json()
    return Array.isArray(rows) ? parseConfig(rows) : DEFAULT_CONFIG
  } catch { return DEFAULT_CONFIG }
}

export function useRemoteConfig(): WebConfig {
  const { data } = useQuery({
    queryKey: ['remote-config'], queryFn: ({ signal }) => fetchRemoteConfig(signal),
    staleTime: 5 * 60_000, refetchInterval: 5 * 60_000, refetchOnWindowFocus: true, retry: 0,
  })
  return data ?? DEFAULT_CONFIG
}

/** Apply the admin's on/off and ordering choices to a provider list. Never returns an empty list. */
export function applyProviderConfig<T extends { id: string }>(list: T[], cfg: WebConfig['providers']): T[] {
  const enabled = list.filter((p) => !cfg.disabled.includes(p.id))
  const base = enabled.length ? enabled : list
  if (!cfg.order.length) return base
  const rank = (id: string) => { const i = cfg.order.indexOf(id); return i === -1 ? 999 : i }
  return [...base].sort((a, b) => rank(a.id) - rank(b.id))
}
