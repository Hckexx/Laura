export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`
}

export function formatRuntime(minutes?: number | null): string | undefined {
  if (!minutes) return undefined
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

export function formatDate(d?: string | null): string | undefined {
  if (!d) return undefined
  const t = new Date(d)
  return Number.isNaN(+t) ? undefined : t.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
