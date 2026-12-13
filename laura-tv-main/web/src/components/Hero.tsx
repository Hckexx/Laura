import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Card } from '../lib/types'
import { detailPath, watchPath } from '../lib/api'
import Icon from './Icon'
import { btn } from './States'

const kindOf = (t: Card['type']) => (t === 'movie' ? 'Movie' : t === 'tv' ? 'Series' : 'Anime')

export function HeroSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-4 sm:px-6">
      <div className="skeleton h-[60vh] min-h-[420px] rounded-[1.75rem] lg:h-[560px]" />
    </div>
  )
}

/** A framed feature with a live "up next" rail beside it. */
export default function Hero({ cards }: { cards: Card[] }) {
  const items = cards.filter((c) => c.backdrop || c.poster).slice(0, 6)
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || items.length < 2) return
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 8000)
    return () => clearInterval(t)
  }, [paused, items.length, i])

  if (items.length === 0) return null
  const c = items[Math.min(i, items.length - 1)]
  const first = c.type === 'tv' ? watchPath('tv', c.id, 1, 1) : c.type === 'mal' ? watchPath('mal', c.id, undefined, 1) : watchPath('movie', c.id)

  return (
    <section className="mx-auto max-w-[1400px] px-4 pt-4 sm:px-6" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative h-[58vh] min-h-[420px] overflow-hidden rounded-[1.75rem] bg-surface ring-1 ring-white/10 lg:h-[560px]">
          {items.map((it, idx) => (
            <img key={`${it.type}-${it.id}`} src={it.backdrop ?? it.poster ?? ''} alt="" fetchPriority={idx === 0 ? 'high' : 'low'}
              className={`absolute inset-0 h-full w-full object-cover object-[50%_25%] transition-opacity duration-700 ${idx === i ? 'opacity-100' : 'opacity-0'}`} />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-bg/80 via-transparent to-transparent" />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
            <div key={`${c.type}-${c.id}`} className="rise max-w-xl">
              <div className="mb-3 flex items-center gap-3 text-sm text-ink/75">
                {c.rating ? <span className="inline-flex items-center gap-1.5 font-semibold text-accent"><Icon name="star" size={14} fill />{c.rating.toFixed(1)}</span> : null}
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[12.5px] backdrop-blur">{kindOf(c.type)}</span>
                {c.year ? <span>{c.year}</span> : null}
              </div>
              <h1 className="font-display text-4xl font-bold leading-[1.02] sm:text-5xl lg:text-[3.6rem]">{c.title}</h1>
              {c.overview ? <p className="mt-4 line-clamp-2 max-w-lg text-[15px] leading-relaxed text-ink/70 sm:line-clamp-3">{c.overview}</p> : null}
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to={first} className={btn('primary', 'lg')}><Icon name="play" size={18} fill /> Play</Link>
                <Link to={detailPath(c.type, c.id)} className={btn('glass', 'lg')}><Icon name="info" size={18} /> Details</Link>
              </div>
            </div>
          </div>
        </div>

        {items.length > 1 ? (
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto lg:flex-col lg:overflow-visible" role="tablist" aria-label="Featured titles">
            {items.map((it, idx) => {
              const on = idx === i
              return (
                <button key={`${it.type}-${it.id}`} role="tab" aria-selected={on} onClick={() => setI(idx)}
                  className={`group relative flex w-[230px] shrink-0 items-center gap-3 overflow-hidden rounded-2xl p-2 text-left ring-1 transition lg:w-auto lg:flex-1 ${on ? 'bg-surface-2 ring-accent/50' : 'bg-surface/60 ring-line hover:bg-surface-2'}`}>
                  <img src={it.backdrop ?? it.poster ?? ''} alt="" loading="lazy" className="aspect-video h-full max-h-14 w-[88px] shrink-0 rounded-lg object-cover lg:max-h-none lg:w-[104px]" />
                  <span className="min-w-0">
                    <span className={`font-display line-clamp-1 text-[14px] font-semibold ${on ? 'text-ink' : 'text-ink/80'}`}>{it.title}</span>
                    <span className="mt-0.5 block text-xs text-muted">{kindOf(it.type)}{it.year ? ` · ${it.year}` : ''}</span>
                  </span>
                  {on ? <span key={`${i}-${paused}`} className="absolute inset-x-0 bottom-0 h-[3px] bg-accent" style={{ width: paused ? '100%' : undefined, animation: paused ? undefined : 'heroFill 8s linear forwards' }} /> : null}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
    </section>
  )
}
