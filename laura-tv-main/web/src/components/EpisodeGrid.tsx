import { Link } from 'react-router-dom'
import { PosterImage } from './Poster'
import Icon from './Icon'

export interface EpisodeCardData {
  number: number
  title: string
  still: string | null
  runtime?: number
  date?: string
  overview?: string
  state?: 'watched' | 'current'
  progress?: number
}

/** Landscape episode cards for the info pages: still, number, runtime, short synopsis, watched state. */
export default function EpisodeGrid({ episodes, hrefFor }: { episodes: EpisodeCardData[]; hrefFor: (n: number) => string }) {
  return (
    <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
      {episodes.map((e) => (
        <li key={e.number}>
          <Link to={hrefFor(e.number)} className="group block">
            <div className={`relative aspect-video overflow-hidden rounded-2xl bg-surface ring-1 transition duration-300 ${e.state === 'current' ? 'ring-2 ring-accent' : 'ring-line group-hover:ring-accent/50'}`}>
              <PosterImage src={e.still} alt={e.title} className={`h-full w-full transition duration-500 group-hover:scale-[1.04] ${e.state === 'watched' ? 'opacity-55' : ''}`} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10" />
              <span className="absolute left-3 top-3 rounded-lg bg-black/65 px-2 py-1 text-xs font-semibold backdrop-blur">E{e.number}</span>
              {e.runtime ? <span className="absolute right-3 top-3 rounded-lg bg-black/65 px-2 py-1 text-xs backdrop-blur">{e.runtime} min</span> : null}
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-12 w-12 scale-90 items-center justify-center rounded-full bg-accent text-accent-ink opacity-0 shadow-xl transition duration-300 group-hover:scale-100 group-hover:opacity-100">
                  <Icon name="play" size={20} fill />
                </span>
              </span>
              {e.state === 'watched' ? <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-lg bg-black/65 px-2 py-1 text-xs backdrop-blur"><Icon name="check" size={13} className="text-accent" /> Watched</span> : null}
              {e.progress ? <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60"><div className="h-full bg-accent" style={{ width: `${Math.min(100, e.progress * 100)}%` }} /></div> : null}
            </div>
            <h3 className={`mt-3 line-clamp-1 text-[15px] font-semibold ${e.state === 'current' ? 'text-accent' : ''}`}>{e.title}</h3>
            {e.date ? <p className="mt-0.5 text-xs text-faint">{e.date}</p> : null}
            {e.overview ? <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted">{e.overview}</p> : null}
          </Link>
        </li>
      ))}
    </ul>
  )
}
