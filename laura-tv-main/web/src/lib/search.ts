import { useQuery } from '@tanstack/react-query'
import { animeToCard, searchAnime, searchMovies, searchTv, toCards } from './api'
import { addRecentSearch } from './library'
import { FUZZY_MIN_SIMILARITY, similarity, spellingVariants } from './fuzzy'
import type { Card } from './types'

export interface SearchResults { movie: Card[]; tv: Card[]; mal: Card[]; all: Card[]; similar?: boolean }

/** Movies, series and anime for one query. Shared by the navbar dropdown and the search page (same cache). */
export function useSearch(q: string) {
  return useQuery({
    queryKey: ['search', q],
    enabled: q.length >= 2,
    queryFn: async ({ signal }): Promise<SearchResults> => {
      const [m, t, a] = await Promise.allSettled([searchMovies(q, signal), searchTv(q, signal), searchAnime(q, signal)])
      if (m.status === 'rejected' && t.status === 'rejected' && a.status === 'rejected') throw m.reason
      let movie = m.status === 'fulfilled' ? toCards(m.value, 'movie') : []
      let tv = t.status === 'fulfilled' ? toCards(t.value, 'tv') : []
      const mal = a.status === 'fulfilled' ? a.value.map(animeToCard) : []
      // Few or no results: try likely spellings ("akasamlo" -> "aakasamlo") and keep only close matches.
      let similar = false
      if (movie.length + tv.length < 3 && q.length >= 4) {
        const close = (c: Card) => similarity(q, c.title) >= FUZZY_MIN_SIMILARITY
        const extraM = new Map<string, Card>()
        const extraT = new Map<string, Card>()
        const variants = spellingVariants(q)
        for (let i = 0; i < variants.length && extraM.size + extraT.size < 3; i += 4) {
          const lists = await Promise.all(variants.slice(i, i + 4).map(async (v) => {
            const [vm, vt] = await Promise.allSettled([searchMovies(v, signal), searchTv(v, signal)])
            return {
              m: vm.status === 'fulfilled' ? toCards(vm.value, 'movie') : [],
              t: vt.status === 'fulfilled' ? toCards(vt.value, 'tv') : [],
            }
          }))
          for (const { m: lm, t: lt } of lists) {
            lm.filter(close).forEach((c) => extraM.set(c.id as any, c))
            lt.filter(close).forEach((c) => extraT.set(c.id as any, c))
          }
        }
        const seenM = new Set(movie.map((c) => c.id)); const seenT = new Set(tv.map((c) => c.id))
        const addM = [...extraM.values()].filter((c) => !seenM.has(c.id)); const addT = [...extraT.values()].filter((c) => !seenT.has(c.id))
        if (addM.length || addT.length) { movie = [...movie, ...addM]; tv = [...tv, ...addT]; similar = true }
      }
      addRecentSearch(q)
      // Interleave so the best of each kind shows up first, instead of one kind drowning the others.
      const all: Card[] = []
      for (let i = 0; i < Math.max(movie.length, tv.length, mal.length); i++) {
        for (const list of [movie, tv, mal]) if (list[i]) all.push(list[i])
      }
      return { movie, tv, mal, all, similar }
    },
    staleTime: 5 * 60_000,
  })
}
