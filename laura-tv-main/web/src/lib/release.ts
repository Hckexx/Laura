import { useQuery } from '@tanstack/react-query'
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'

export interface Release {
  version: string
  versionCode?: number
  url: string
  notes?: string
  sizeBytes?: number
  date?: string
}

const env = import.meta.env as Record<string, string | undefined>
export type ReleasePlatform = 'android' | 'tv'
const FALLBACK_URL = env.VITE_APK_URL || ''
const FALLBACK_VERSION = env.VITE_APK_VERSION || ''
const TV_FALLBACK_URL = env.VITE_TV_APK_URL || ''
const TV_FALLBACK_VERSION = env.VITE_TV_APK_VERSION || ''
const BUNDLED_APK = '/downloads/LauraTV.apk'
const BUNDLED_TV_APK = '/downloads/LauraTV-TV.apk'
/** A TV build must never be offered as the phone app (and the other way round). */
const isTvFile = (url: string) => /[-_/.]tv[-_.]/i.test((url.split('?')[0].split('/').pop() ?? ''))
/** Direct link to the APK asset on the GitHub release. Update when you publish a new build (or set VITE_APK_URL). */
const DEFAULT_APK = 'https://github.com/Hckexx/apk-release/releases/download/laura/LauraTV-1.15.0-vc17-release.apk'
const DEFAULT_VERSION = '1.15.0'

const pick = (row: Record<string, unknown>, keys: string[]) => {
  for (const k of keys) { const v = row[k]; if (typeof v === 'string' && v.trim()) return v.trim() }
  return undefined
}
const num = (row: Record<string, unknown>, keys: string[]) => {
  for (const k of keys) { const v = Number(row[k]); if (Number.isFinite(v) && v > 0) return v }
  return undefined
}

async function query(filter: string, signal?: AbortSignal): Promise<Record<string, unknown>[] | null> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/app_releases?select=*${filter}&limit=10`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }, signal,
  })
  if (!res.ok) return null
  const rows = await res.json()
  return Array.isArray(rows) ? rows : null
}

/**
 * The Android build to offer on the landing page: the active release from your Supabase `app_releases`
 * table (the same one LauraAdmin manages), or VITE_APK_URL as a fixed fallback (e.g. a GitHub release link).
 */
export async function fetchRelease(platform: ReleasePlatform = 'android', signal?: AbortSignal): Promise<Release | null> {
  let rows: Record<string, unknown>[] | null = null
  if (hasSupabase) {
    rows = (await query('&is_active=eq.true&order=created_at.desc', signal)) ?? (await query('&order=created_at.desc', signal))
  }
  const wantTv = platform === 'tv'
  const android = (rows ?? []).filter((r) => {
    const p = String(r.platform ?? '').toLowerCase()
    return wantTv ? p === 'tv' : !p || p === 'android'
  })
  android.sort((a, b) => (num(b, ['version_code']) ?? 0) - (num(a, ['version_code']) ?? 0))
  for (const r of android) {
    const url = pick(r, ['apk_path', 'download_url', 'apk_url', 'url', 'file_url', 'apk'])
    if (!url) continue
    if (!wantTv && isTvFile(url)) continue // a TV APK saved on the wrong platform is skipped
    let sizeBytes = num(r, ['size_bytes', 'file_size', 'size'])
    if (!sizeBytes) sizeBytes = await headSize(url, signal) // the file size, read from the file itself
    return {
      url,
      version: pick(r, ['version_name', 'version', 'versionName']) ?? (FALLBACK_VERSION || ''),
      versionCode: num(r, ['version_code']),
      notes: pick(r, ['release_notes', 'notes', 'changelog', 'message', 'description']),
      sizeBytes,
      date: pick(r, ['published_at', 'created_at']),
    }
  }
  if (wantTv) {
    if (TV_FALLBACK_URL) return { url: TV_FALLBACK_URL, version: TV_FALLBACK_VERSION }
    return fetchBundled(BUNDLED_TV_APK, TV_FALLBACK_VERSION, signal)
  }
  if (FALLBACK_URL && !isTvFile(FALLBACK_URL)) return { url: FALLBACK_URL, version: FALLBACK_VERSION }
  return (await fetchBundled(BUNDLED_APK, FALLBACK_VERSION, signal)) ?? { url: DEFAULT_APK, version: FALLBACK_VERSION || DEFAULT_VERSION }
}

async function headSize(url: string, signal?: AbortSignal): Promise<number | undefined> {
  try {
    const res = await fetch(url, { method: 'HEAD', signal })
    const len = Number(res.headers.get('content-length'))
    const type = res.headers.get('content-type') ?? ''
    return res.ok && !type.includes('text/html') && Number.isFinite(len) && len > 0 ? len : undefined
  } catch { return undefined }
}

/** An APK dropped into public/downloads/LauraTV.apk is served by the site itself. */
async function fetchBundled(file: string, version: string, signal?: AbortSignal): Promise<Release | null> {
  try {
    const res = await fetch(file, { method: 'HEAD', signal })
    const type = res.headers.get('content-type') ?? ''
    if (!res.ok || type.includes('text/html')) return null // a missing file falls through to index.html
    const len = Number(res.headers.get('content-length'))
    const modified = res.headers.get('last-modified')
    return {
      url: file, version,
      sizeBytes: Number.isFinite(len) && len > 0 ? len : undefined,
      date: modified ? new Date(modified).toISOString() : undefined,
    }
  } catch { return null }
}

export function useRelease(platform: ReleasePlatform = 'android') {
  return useQuery({ queryKey: ['release', platform], queryFn: ({ signal }) => fetchRelease(platform, signal), staleTime: 10 * 60_000, retry: 1 })
}

export const formatBytes = (n?: number) => (n ? `${(n / 1024 / 1024).toFixed(n > 100 * 1024 * 1024 ? 0 : 1)} MB` : undefined)
export const isAndroid = () => typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
