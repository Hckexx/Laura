import { Link } from 'react-router-dom'
import { PosterImage } from './Poster'
import Icon from './Icon'

export interface EpisodeRow {
  number: number
  title: string
  still?: string | null
  meta?: string
  overview?: string
  badge?: string
}

export default function EpisodeList({
  episodes, hrefFor, current, compact = false, className = '',
}: { episodes: EpisodeRow[]; hrefFor: (n: number) => string; current?: number; compact?: boolean; className?: string }) {
  return (
    <ul className={`space-y-2 ${className}`}>
      {episodes.map((e) => {
        const active = e.number === current
        return (
          <li key={e.number}>
            <Link to={hrefFor(e.number)} aria-current={active ? 'true' : undefined}
              className={`group flex gap-3.5 rounded-xl p-2.5 ring-1 transition ${active ? 'bg-accent/10 ring-accent/40' : 'bg-surface ring-line hover:bg-surface-2'}`}>
              {e.still !== undefined ? (
                <div className={`relative shrink-0 overflow-hidden rounded-lg bg-surface-2 ${compact ? 'w-28' : 'w-32 sm:w-44'} aspect-video`}>
                  <PosterImage src={e.still} alt={e.title} className="h-full w-full" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100"><Icon name="play" fill /></span>
                </div>
              ) : (
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center self-center rounded-lg text-sm font-semibold ${active ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}>{e.number}</div>
              )}
              <div className="min-w-0 flex-1 self-center">
                <p className={`line-clamp-1 text-sm font-medium ${active ? 'text-accent' : ''}`}>
                  {e.still !== undefined ? `${e.number}. ` : ''}{e.title}
                </p>
                {e.meta || e.badge ? (
                  <p className="mt-0.5 text-xs text-muted">{[e.badge, e.meta].filter(Boolean).join(' · ')}</p>
                ) : null}
                {!compact && e.overview ? <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{e.overview}</p> : null}
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
