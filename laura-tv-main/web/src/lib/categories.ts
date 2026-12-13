import type { IconName } from '../components/Icon'

/**
 * Browse-by-category. TMDB uses different genre ids for movies and series, and "|" means "any of".
 * A category with no `tv` (or no `movie`) simply hides that tab.
 */
export interface Category {
  slug: string
  name: string
  tagline: string
  icon: IconName
  hue: number
  movie?: string
  tv?: string
}

export const categories: Category[] = [
  { slug: 'action', name: 'Action & adventure', tagline: 'Chases, fights and big finishes', icon: 'bolt', hue: 24, movie: '28|12', tv: '10759' },
  { slug: 'comedy', name: 'Comedy', tagline: 'Easy laughs, any mood', icon: 'smile', hue: 48, movie: '35', tv: '35' },
  { slug: 'thriller', name: 'Thrillers', tagline: 'Edge of your seat', icon: 'eye', hue: 350, movie: '53', tv: '9648|80' },
  { slug: 'horror', name: 'Horror', tagline: 'Lights on, or off', icon: 'alert', hue: 0, movie: '27' },
  { slug: 'scifi', name: 'Sci-fi & fantasy', tagline: 'Other worlds, other rules', icon: 'spark', hue: 262, movie: '878|14', tv: '10765' },
  { slug: 'romance', name: 'Romance', tagline: 'Date night, sorted', icon: 'heart', hue: 332, movie: '10749' },
  { slug: 'drama', name: 'Drama', tagline: 'Stories that stay with you', icon: 'film', hue: 210, movie: '18', tv: '18' },
  { slug: 'crime', name: 'Crime & mystery', tagline: 'Whodunits and heists', icon: 'search', hue: 190, movie: '80|9648', tv: '80|9648' },
  { slug: 'animation', name: 'Animation', tagline: 'Not just for kids', icon: 'play', hue: 150, movie: '16', tv: '16' },
  { slug: 'family', name: 'Family night', tagline: 'Everyone on the couch', icon: 'home', hue: 120, movie: '10751', tv: '10751|10762' },
  { slug: 'documentary', name: 'Documentaries', tagline: 'Real stories, real places', icon: 'globe', hue: 170, movie: '99', tv: '99' },
  { slug: 'history', name: 'War & history', tagline: 'Moments that shaped the world', icon: 'clock', hue: 36, movie: '10752|36', tv: '10768' },
  { slug: 'reality', name: 'Reality & talk', tagline: 'Unscripted and unmissable', icon: 'users', hue: 300, tv: '10764|10767' },
]

export const categoryBySlug = (slug?: string) => categories.find((c) => c.slug === slug)

export type Sort = 'popular' | 'top' | 'new' | 'gems'
export const sorts: { id: Sort; label: string }[] = [
  { id: 'popular', label: 'Popular' },
  { id: 'top', label: 'Top rated' },
  { id: 'new', label: 'New' },
  { id: 'gems', label: 'Hidden gems' },
]

const today = () => new Date().toISOString().slice(0, 10)

/** TMDB discover parameters for a category + tab + sort. */
export function discoverParams(genres: string, kind: 'movie' | 'tv', sort: Sort, page: number): Record<string, string> {
  const dateField = kind === 'movie' ? 'primary_release_date' : 'first_air_date'
  const base: Record<string, string> = { with_genres: genres, page: String(page), include_adult: 'false' }
  switch (sort) {
    case 'top': return { ...base, sort_by: 'vote_average.desc', 'vote_count.gte': kind === 'movie' ? '1500' : '500' }
    case 'new': return { ...base, sort_by: `${dateField}.desc`, [`${dateField}.lte`]: today(), 'vote_count.gte': '40' }
    case 'gems': return { ...base, sort_by: 'vote_average.desc', 'vote_average.gte': '7.3', 'vote_count.gte': '200', 'vote_count.lte': '2500' }
    default: return { ...base, sort_by: 'popularity.desc' }
  }
}
