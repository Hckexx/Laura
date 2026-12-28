import { apiGet } from './http'
import type { AnimeEpisode, AnimeItem, Card, Genre, MediaItem } from './types'

const list = (d: any): any[] => (Array.isArray(d) ? d : d?.data ?? d?.results ?? [])
const one = (d: any) => (d && typeof d === 'object' && 'data' in d && !('id' in d) ? d.data : d)

// ---------- images
export const img = (path: string | null | undefined, size: 'w185' | 'w342' | 'w500' | 'w780' | 'original' | 'w300' = 'w342') =>
  path ? (path.startsWith('http') ? path : `https://image.tmdb.org/t/p/${size}${path}`) : null

// ---------- TMDB (via the LauraTV API)
export const fetchTrending = (type: 'movies' | 'tv') => apiGet(`/trending/${type}`).then(list)
export const fetchMovieList = (kind: 'popular' | 'top-rated' | 'upcoming' | 'now-playing') => apiGet(`/movies/${kind}`).then(list)
export const fetchTvList = (kind: 'popular' | 'top-rated' | 'airing-today') => apiGet(`/tv/${kind}`).then(list)
export const fetchMovie = (id: number) => apiGet(`/movies/${id}`).then(one)
export const fetchTv = (id: number) => apiGet(`/tv/${id}`).then(one)
export const fetchCredits = (type: 'movie' | 'tv', id: number) =>
  apiGet(`/${type === 'movie' ? 'movies' : 'tv'}/${id}/credits`).then(one)
export const fetchSimilar = (type: 'movie' | 'tv', id: number) =>
  apiGet(`/${type === 'movie' ? 'movies' : 'tv'}/${id}/similar`).then(list)
export const fetchVideos = (type: 'movie' | 'tv', id: number) =>
  apiGet(`/${type === 'movie' ? 'movies' : 'tv'}/${id}/videos`).then(list)
export const fetchSeason = (tvId: number, season: number) => apiGet(`/tv/${tvId}/season/${season}`).then(one)
export const fetchGenres = (type: 'movie' | 'tv'): Promise<Genre[]> =>
  apiGet(`/${type === 'movie' ? 'movies' : 'tv'}/genres`).then((d) => (Array.isArray(one(d)) ? one(d) : one(d)?.genres ?? []))
export const discover = (type: 'movie' | 'tv', genreId?: number, page = 1) =>
  apiGet(`/discover/${type}?${new URLSearchParams({ ...(genreId ? { with_genres: String(genreId) } : {}), page: String(page) })}`).then(list)
/** Free-form TMDB discover through ibrax: genres, sort order, vote and date filters all pass straight through. */
export const discoverFiltered = (type: 'movie' | 'tv', params: Record<string, string>) =>
  apiGet(`/discover/${type}/filter?${new URLSearchParams(params)}`).then(list)
export const searchMovies = (q: string, signal?: AbortSignal) =>
  apiGet(`/search/movie?query=${encodeURIComponent(q)}`, { signal, retries: 1 }).then(list)
export const searchTv = (q: string, signal?: AbortSignal) =>
  apiGet(`/search/tv?query=${encodeURIComponent(q)}`, { signal, retries: 1 }).then(list)

// ---------- Anime (Jikan/AniList behind the LauraTV API)
export interface AnimeHome { airing: AnimeItem[]; season: AnimeItem[]; top: AnimeItem[]; popular: AnimeItem[]; upcoming: AnimeItem[] }
export const fetchAnimeHome = (): Promise<AnimeHome> =>
  apiGet('/anime/home').then((d) => {
    const x = one(d) ?? {}
    return { airing: x.airing ?? [], season: x.season ?? [], top: x.top ?? [], popular: x.popular ?? [], upcoming: x.upcoming ?? [] }
  })
export const fetchAnimeSchedule = (day: string): Promise<AnimeItem[]> =>
  apiGet(`/anime/schedule?day=${day}`).then((d) => {
    const x = one(d)
    return Array.isArray(x) ? x : x?.results ?? x?.items ?? list(d)
  })
export const fetchAnime = (malId: number): Promise<AnimeItem> => apiGet(`/anime/${malId}`).then(one)
export const fetchAnimeEpisodes = (malId: number): Promise<AnimeEpisode[]> =>
  apiGet(`/anime/${malId}/episodes`).then((d) => {
    const x = one(d)
    return Array.isArray(x) ? x : x?.episodes ?? []
  })
export const searchAnime = (q: string, signal?: AbortSignal): Promise<AnimeItem[]> =>
  apiGet(`/anime/search?query=${encodeURIComponent(q)}`, { signal, retries: 1 }).then((d) => {
    const x = one(d)
    return Array.isArray(x) ? x : x?.results ?? []
  })

export interface AnimeTmdb { tmdbId: number; mediaType: 'movie' | 'tv'; season?: number; episode?: number; title?: string; source?: string }
export const fetchAnimeTmdb = (malId: number, episode?: number): Promise<AnimeTmdb> =>
  apiGet(`/anime/${malId}/tmdb${episode ? `?episode=${episode}` : ''}`, { retries: 1, timeoutMs: 30000 }).then(one)

// ---------- helpers
export const yearOf = (d?: string) => (d ? d.slice(0, 4) : undefined)

export function mediaToCard(m: MediaItem, forced?: 'movie' | 'tv'): Card | null {
  const type = forced ?? (m.media_type === 'tv' ? 'tv' : m.media_type === 'movie' ? 'movie' : m.title ? 'movie' : 'tv')
  if (m.media_type === 'person') return null
  const title = m.title ?? m.name
  if (!title) return null
  return {
    type,
    id: m.id,
    title,
    poster: img(m.poster_path, 'w342'),
    backdrop: img(m.backdrop_path, 'w780'),
    year: yearOf(m.release_date ?? m.first_air_date),
    rating: m.vote_average || undefined,
    overview: m.overview,
  }
}

export const animeToCard = (a: AnimeItem): Card => ({
  type: 'mal',
  id: a.malId,
  title: a.title,
  poster: a.posterUrl,
  backdrop: a.bannerUrl ?? a.posterUrl,
  year: a.year ? String(a.year) : undefined,
  rating: a.score,
  overview: a.synopsis,
})

export const toCards = (items: MediaItem[] | undefined, forced?: 'movie' | 'tv'): Card[] =>
  (items ?? []).map((m) => mediaToCard(m, forced)).filter((c): c is Card => !!c)

export function trailerKey(videos: any[]): string | null {
  const yt = (videos ?? []).filter((v) => v.site === 'YouTube')
  return (
    yt.find((v) => v.type === 'Trailer' && v.official)?.key ??
    yt.find((v) => v.type === 'Trailer')?.key ??
    yt.find((v) => v.type === 'Teaser')?.key ??
    yt[0]?.key ??
    null
  )
}

export const detailPath = (type: 'movie' | 'tv' | 'mal', id: number) =>
  type === 'movie' ? `/movie/${id}` : type === 'tv' ? `/tv/${id}` : `/anime/${id}`

export function watchPath(type: 'movie' | 'tv' | 'mal', id: number, season?: number, episode?: number) {
  const q = new URLSearchParams()
  if (season !== undefined && type === 'tv') q.set('s', String(season))
  if (episode !== undefined) q.set('e', String(episode))
  const qs = q.toString()
  return `/watch/${type}/${id}${qs ? `?${qs}` : ''}`
}
