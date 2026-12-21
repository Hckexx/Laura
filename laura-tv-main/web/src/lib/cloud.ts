import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL, APP_VERSION_CODE } from './config'

const headers = (): HeadersInit => ({ apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' })

export interface Announcement {
  id: string
  title: string
  message: string
  type: 'info' | 'warning' | 'maintenance'
  maintenance_mode: boolean
  created_at: string
  starts_at?: string | null
  ends_at?: string | null
  /** Who the notice is for. Missing on databases that have not run migration 005, which means everyone. */
  platform?: 'all' | 'android' | 'web'
}

/** Active announcements. The database already hides ones outside their schedule window. */
export async function fetchAnnouncements(signal?: AbortSignal): Promise<Announcement[]> {
  if (!hasSupabase) return []
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/app_announcements?select=*&is_active=eq.true&order=created_at.desc&limit=25`,
    { headers: headers(), signal },
  )
  if (!res.ok) throw new Error(`Announcements HTTP ${res.status}`)
  const rows = (await res.json()) as Announcement[]
  return Array.isArray(rows) ? rows.filter((a) => !a.platform || a.platform === 'all' || a.platform === 'web') : []
}

export function deviceId(): string {
  const key = 'lauratv.device'
  try {
    let id = localStorage.getItem(key)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(key, id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

/** Counts this browser as active (shows up next to the app's users in LauraAdmin). Fire-and-forget. */
export function sendHeartbeat() {
  if (!hasSupabase) return
  fetch(`${SUPABASE_URL}/rest/v1/rpc/app_heartbeat`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ p_device: deviceId(), p_platform: 'web', p_version: APP_VERSION_CODE }),
    keepalive: true,
  }).catch(() => {})
}
