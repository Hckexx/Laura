import { useQuery } from '@tanstack/react-query'
import { useCallback } from 'react'
import { createStore } from './store'
import { fetchAnnouncements, type Announcement } from './cloud'
import { hasSupabase } from './config'

const readStore = createStore<string[]>('lauratv.inbox.read', [], (r) => (Array.isArray(r) ? r.filter((x) => typeof x === 'string') : []))
const dismissedStore = createStore<string[]>('lauratv.inbox.dismissed', [], (r) => (Array.isArray(r) ? r.filter((x) => typeof x === 'string') : []))

export function useInbox() {
  const read = readStore.use()
  const dismissed = dismissedStore.use()
  const { data = [] } = useQuery({
    queryKey: ['announcements'],
    queryFn: ({ signal }) => fetchAnnouncements(signal),
    enabled: hasSupabase,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: true,
    staleTime: 60_000,
    retry: 1,
  })

  const maintenance = data.find((a) => a.maintenance_mode || a.type === 'maintenance') ?? null
  const items: Announcement[] = data.filter((a) => a !== maintenance)
  const unread = items.filter((a) => !read.includes(a.id)).length
  // Only the newest non-maintenance notice is shown as a banner, and only until it is dismissed.
  const banner = items.find((a) => !dismissed.includes(a.id)) ?? null

  const markAllRead = useCallback(() => readStore.update((r) => Array.from(new Set([...r, ...items.map((a) => a.id)]))), [items])
  const dismiss = useCallback((id: string) => {
    dismissedStore.update((d) => Array.from(new Set([...d, id])).slice(-50))
    readStore.update((r) => Array.from(new Set([...r, id])).slice(-100))
  }, [])

  return { items, unread, banner, maintenance, markAllRead, dismiss }
}
