export type ProviderId =
  | 'vidbolt' | 'embedmaster' | 'vidlink' | 'poseidon' | 'zeus' | 'hades' | 'cinesrc' | 'bingeapi' | 'iris'

/** 'mal' = an anime, addressed by its MyAnimeList id. */
export type WatchType = 'movie' | 'tv' | 'mal'

export interface MediaItem {
  id: number
  title?: string
  name?: string
  poster_path?: string | null
  backdrop_path?: string | null
  overview?: string
  vote_average?: number
  release_date?: string
  first_air_date?: string
  media_type?: string
  genre_ids?: number[]
}

export interface Genre { id: number; name: string }

export interface AnimeItem {
  malId: number
  title: string
  titleJapanese?: string
  posterUrl: string | null
  bannerUrl: string | null
  score?: number
  year?: number
  type?: string
  status?: string
  episodes?: number | null
  synopsis?: string
  genres: string[]
  season?: string
  rating?: string
  duration?: string
  trailerKey?: string
}

export interface AnimeEpisode {
  number: number
  title: string
  aired?: string
  filler?: boolean
  recap?: boolean
}

/** A card the UI can draw, whatever the source. */
export interface Card {
  type: WatchType
  id: number
  title: string
  poster: string | null
  year?: string
  rating?: number
  overview?: string
  backdrop?: string | null
}
