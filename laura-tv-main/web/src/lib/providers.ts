import type { ProviderId } from './types'

export interface Provider {
  id: ProviderId
  name: string
  baseDomain: string
  getUrl: (mediaId: number, mediaType: string, season?: number, episode?: number) => string
  /** Players that can play anime straight from a MAL id (no TMDB mapping needed). */
  animeUrl?: (malId: number, episode: number, audio: 'sub' | 'dub') => string
}

const okSeason = (s?: number | null): s is number => s !== undefined && s !== null && Number.isInteger(s) && s >= 0
const okEpisode = (e?: number | null): e is number => e !== undefined && e !== null && Number.isInteger(e) && e >= 1

const all: Provider[] = [
  {
    id: 'vidbolt', name: 'Helios', baseDomain: 'vidbolt.pro',
    getUrl: (id, type, season, episode) => {
      const q = 'theme=e5b869&autoPlay=true'
      if (type === 'movie') return `https://vidbolt.pro/movie/${id}?${q}`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://vidbolt.pro/tv/${id}/${season}/${episode}?${q}`
      return `https://vidbolt.pro/tv/${id}?${q}`
    },
    animeUrl: (malId, episode) => `https://vidbolt.pro/anime/mal/${malId}/${Math.max(1, Math.floor(episode))}?theme=e5b869&autoPlay=true`,
  },
  {
    id: 'iris', name: 'Iris', baseDomain: 'vidly.pro',
    getUrl: (id, type, season, episode) => {
      const q = 'color=e5b869&nextEpisode=0&autoplay=1'
      if (type === 'movie') return `https://vidly.pro/movie/${id}?${q}`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://vidly.pro/tv/${id}/${season}/${episode}?${q}`
      return `https://vidly.pro/tv/${id}/1/1?${q}`
    },
    animeUrl: (malId, episode, audio) => `https://vidly.pro/anime/mal/${malId}/${Math.max(1, Math.floor(episode))}/${audio}?color=e5b869&nextEpisode=0&autoplay=1`,
  },
  {
    id: 'embedmaster', name: 'Apollo', baseDomain: 'embedmaster.link',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://embedmaster.link/movie/${id}`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://embedmaster.link/tv/${id}/${season}/${episode}`
      return `https://embedmaster.link/tv/${id}`
    },
  },
  {
    id: 'vidlink', name: 'Hermes', baseDomain: 'vidlink.pro',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://vidlink.pro/movie/${id}`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://vidlink.pro/tv/${id}/${season}/${episode}`
      return `https://vidlink.pro/tv/${id}`
    },
  },
  {
    id: 'poseidon', name: 'Poseidon', baseDomain: 'vidking.net',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://www.vidking.net/embed/movie/${id}`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://www.vidking.net/embed/tv/${id}/${season}/${episode}`
      return `https://www.vidking.net/embed/tv/${id}`
    },
  },
  {
    id: 'zeus', name: 'Zeus', baseDomain: 'vidsrc.sbs',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://vidsrc.sbs/embed/movie/${id}`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://vidsrc.sbs/embed/tv/${id}/${season}/${episode}`
      return `https://vidsrc.sbs/embed/tv/${id}`
    },
  },
  {
    id: 'hades', name: 'Hades', baseDomain: 'vidnest.fun',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://vidnest.fun/movie/${id}?server=gama`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://vidnest.fun/tv/${id}/${season}/${episode}?server=gama`
      return `https://vidnest.fun/tv/${id}?server=gama`
    },
  },
  {
    id: 'cinesrc', name: 'Nyx', baseDomain: 'cinesrc.st',
    getUrl: (id, type, season, episode) => {
      // autonext=false: LauraTV owns "Next episode", so the player must not navigate by itself.
      const q = 'color=%23e5b869&autonext=false&continueprompt=false'
      if (type === 'movie') return `https://cinesrc.st/embed/movie/${id}?${q}`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://cinesrc.st/embed/tv/${id}?s=${season}&e=${episode}&${q}`
      return `https://cinesrc.st/embed/tv/${id}?${q}`
    },
  },
  {
    id: 'bingeapi', name: 'Selene', baseDomain: 'bingeapi.st',
    getUrl: (id, type, season, episode) => {
      const q = 'color=e5b869'
      if (type === 'movie') return `https://bingeapi.st/embed/movie/${id}?${q}`
      if (type === 'tv' && okSeason(season) && okEpisode(episode)) return `https://bingeapi.st/embed/tv/${id}/${season}/${episode}?${q}`
      return `https://bingeapi.st/embed/tv/${id}?${q}`
    },
  },
]

/** Servers shown on the site, in order: Selene (default), Nyx, then the rest. Poseidon, Zeus and Hades are retired on the site. Iris is retired on the site (it detects the sandbox, so with Shield off it shows ads); it stays in the code. VidCore is app-only. */
const order = ['bingeapi', 'cinesrc', 'vidbolt', 'embedmaster', 'vidlink']
export const providers: Provider[] = all.filter((p) => order.includes(p.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))

/** Anime: Helios plays straight from the MAL id; the others use the server's MAL -> TMDB mapping. */
export const animeProviders: Provider[] = providers

export const providerById = (id: string | undefined | null) => providers.find((p) => p.id === id)
