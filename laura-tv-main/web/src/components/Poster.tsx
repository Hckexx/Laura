import { Link } from 'react-router-dom'
import { useState } from 'react'
import type { Card } from '../lib/types'
import { detailPath } from '../lib/api'
import Icon from './Icon'
import { myList } from '../lib/library'
import { toast } from '../lib/toast'

export function PosterSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={className}>
      <div className="skeleton aspect-[2/3] rounded-xl" />
      <div className="skeleton mt-2.5 h-3 w-4/5 rounded" />
      <div className="skeleton mt-1.5 h-3 w-1/3 rounded" />
    </div>
  )
}

export function PosterImage({ src, alt, className = '' }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-surface-2 p-3 text-center text-xs text-muted ${className}`}>
        {alt}
      </div>
    )
  }
  return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={`object-cover ${className}`} />
}

export default function Poster({
  card, progress, to, badge, className = '',
}: { card: Card; progress?: number; to?: string; badge?: string; className?: string }) {
  const list = myList.use()
  const inList = list.some((i) => i.mediaId === card.id && i.mediaType === card.type)
  const kind = card.type === 'movie' ? 'Movie' : card.type === 'tv' ? 'Series' : 'Anime'
  return (
    <div className={`group relative ${className}`}>
      <Link to={to ?? detailPath(card.type, card.id)} className="block">
        <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.9)] group-hover:ring-accent/60">
          <PosterImage src={card.poster} alt={card.title} className="h-full w-full transition duration-500 group-hover:scale-[1.06]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-0 transition duration-300 group-hover:opacity-100 group-focus-within:opacity-100" />
          {card.overview ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-16 hidden flex-col justify-end bg-gradient-to-t from-black/90 via-black/70 to-transparent px-3 pb-1 pt-8 opacity-0 transition duration-300 md:flex group-hover:opacity-100 group-hover:delay-[600ms]">
              <p className="line-clamp-5 text-[11.5px] leading-snug text-ink/85">{card.overview}</p>
            </div>
          ) : null}
          <span className="absolute bottom-3 left-3 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-accent text-accent-ink opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <Icon name="play" size={16} fill />
          </span>
          {card.rating ? (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[11px] font-semibold backdrop-blur">
              <Icon name="star" size={10} fill className="text-accent" />{card.rating.toFixed(1)}
            </span>
          ) : null}
          {badge ? <span className="absolute right-2 top-2 rounded-full bg-accent px-2 py-1 text-[11px] font-semibold text-accent-ink">{badge}</span> : null}
          {progress !== undefined && progress > 0 ? (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60"><div className="h-full bg-accent" style={{ width: `${Math.min(100, Math.max(3, progress * 100))}%` }} /></div>
          ) : null}
        </div>
        <p className="mt-3 line-clamp-1 text-[14px] font-semibold leading-tight">{card.title}</p>
        <p className="mt-1 text-xs text-muted">{kind}{card.year ? <span className="text-faint">  {card.year}</span> : null}</p>
      </Link>
      <button
        onClick={() => { myList.toggle({ mediaId: card.id, mediaType: card.type, title: card.title, poster: card.poster, year: card.year }); toast(inList ? 'Removed from My List' : `Added ${card.title}`) }}
        aria-label={inList ? 'Remove from My List' : 'Add to My List'} aria-pressed={inList}
        className={`absolute bottom-[3.2rem] right-2 hidden h-9 w-9 items-center justify-center rounded-full backdrop-blur transition duration-300 md:flex ${inList ? 'bg-accent text-accent-ink opacity-100' : 'bg-black/70 text-ink opacity-0 hover:bg-accent hover:text-accent-ink group-hover:opacity-100 focus-visible:opacity-100'}`}>
        <Icon name={inList ? 'check' : 'plus'} size={16} />
      </button>
    </div>
  )
}
