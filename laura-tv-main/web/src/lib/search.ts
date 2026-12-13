import { useQuery } from '@tanstack/react-query'
import { animeToCard, searchAnime, searchMovies, searchTv, toCards } from './api'
import { addRecentSearch } from './library'
import type { Card } from './types'

export interface SearchResults { movie: Card[]; tv: Card[]; mal: Card[]; all: Card[] }

/** Movies, series and anime for one query. Shared by the navbar dropdown and the search page (same cache). */
export function useSearch(q: string) {
  return useQuery({
    queryKey: ['search', q],
    enabled: q.length >= 2,
    queryFn: async ({ signal }): Promise<SearchResults> => {
      const [m, t, a] = await Promise.allSettled([searchMovies(q, signal), searchTv(q, signal), searchAnime(q, signal)])
      if (m.status === 'rejected' && t.status === 'rejected' && a.status === 'rejected') throw m.reason
      const movie = m.status === 'fulfilled' ? toCards(m.value, 'movie') : []
      const tv = t.status === 'fulfilled' ? toCards(t.value, 'tv') : []
      const mal = a.status === 'fulfilled' ? a.value.map(animeToCard) : []
      addRecentSearch(q)
      // Interleave so the best of each kind shows up first, instead of one kind drowning the others.
      const all: Card[] = []
      for (let i = 0; i < Math.max(movie.length, tv.length, mal.length); i++) {
        for (const list of [movie, tv, mal]) if (list[i]) all.push(list[i])
      }
      return { movie, tv, mal, all }
    },
    staleTime: 5 * 60_000,
  })
}
