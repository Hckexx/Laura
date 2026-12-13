import { useQuery } from '@tanstack/react-query'
import { animeToCard, fetchAnimeHome, toCards } from './api'
import type { Card, MediaItem } from './types'

/** A query that returns ready-to-draw cards. */
export function useCards(key: unknown[], fn: () => Promise<MediaItem[]>, forced?: 'movie' | 'tv') {
  return useQuery({ queryKey: key, queryFn: async (): Promise<Card[]> => toCards(await fn(), forced), staleTime: 10 * 60_000 })
}

export function useAnimeHome() {
  return useQuery({
    queryKey: ['anime-home'],
    queryFn: async () => {
      const h = await fetchAnimeHome()
      return {
        airing: h.airing.map(animeToCard),
        season: h.season.map(animeToCard),
        top: h.top.map(animeToCard),
        popular: h.popular.map(animeToCard),
        upcoming: h.upcoming.map(animeToCard),
      }
    },
    staleTime: 15 * 60_000,
  })
}
