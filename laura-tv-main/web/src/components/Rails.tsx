import { useRef } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { PosterImage } from './Poster'
import { SectionHeader } from './Row'
import { detailPath } from '../lib/api'
import type { Card } from '../lib/types'

function useScroller() {
  const ref = useRef<HTMLDivElement>(null)
  const by = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  return { ref, by }
}

function Arrows({ by }: { by: (d: 1 | -1) => void }) {
  const cls = 'absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-bg/90 text-ink opacity-0 ring-1 ring-white/10 backdrop-blur transition hover:text-accent group-hover/rail:opacity-100 lg:flex'
  return (
    <>
      <button onClick={() => by(-1)} aria-label="Scroll left" className={`${cls} -left-4`}><Icon name="left" /></button>
      <button onClick={() => by(1)} aria-label="Scroll right" className={`${cls} -right-4`}><Icon name="right" /></button>
    </>
  )
}

/** A ranked row: oversized outlined numbers sit behind each poster. */
export function TopTen({ title, subtitle, cards, loading }: { title: string; subtitle?: string; cards?: Card[]; loading?: boolean }) {
  const { ref, by } = useScroller()
  if (!loading && (!cards || cards.length === 0)) return null
  const items = (cards ?? []).slice(0, 10)
  return (
    <section className="group/rail">
      <SectionHeader title={title} subtitle={subtitle} />
      <div className="relative">
        <div ref={ref} className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-[230px] w-[230px] shrink-0 rounded-2xl" />)
            : items.map((c, i) => (
                <Link key={`${c.type}-${c.id}`} to={detailPath(c.type, c.id)} className="group relative flex h-[230px] w-[215px] shrink-0 snap-start items-end sm:h-[250px] sm:w-[235px]">
                  <span aria-hidden="true"
                    className="font-display pointer-events-none absolute -left-1 bottom-0 select-none text-[170px] font-extrabold leading-[0.78] tracking-[-0.08em] text-transparent transition duration-300 group-hover:scale-105 sm:text-[190px]"
                    style={{ WebkitTextStroke: '3px rgb(var(--theme-accent-rgb) / 0.75)' }}>
                    {i + 1}
                  </span>
                  <div className="relative ml-auto aspect-[2/3] h-full overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition duration-300 group-hover:-translate-y-1.5 group-hover:ring-accent/60 group-hover:shadow-[0_20px_44px_-14px_rgba(0,0,0,0.95)]">
                    <PosterImage src={c.poster} alt={c.title} className="h-full w-full" />
                  </div>
                  <span className="sr-only">{c.title}</span>
                </Link>
              ))}
        </div>
        <Arrows by={by} />
      </div>
    </section>
  )
}

/** Landscape cards for a change of rhythm between poster rows. */
export function WideRow({ title, subtitle, cards, loading, action }: {
  title: string; subtitle?: string; cards?: Card[]; loading?: boolean; action?: { label: string; to: string }
}) {
  const { ref, by } = useScroller()
  if (!loading && (!cards || cards.length === 0)) return null
  return (
    <section className="group/rail">
      <SectionHeader title={title} subtitle={subtitle} action={action} />
      <div className="relative">
        <div ref={ref} className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton aspect-video w-[280px] shrink-0 rounded-2xl sm:w-[330px]" />)
            : cards!.map((c) => (
                <Link key={`${c.type}-${c.id}`} to={detailPath(c.type, c.id)} className="group relative block aspect-video w-[280px] shrink-0 snap-start overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:ring-accent/60 hover:shadow-[0_20px_44px_-14px_rgba(0,0,0,0.95)] sm:w-[330px]">
                  <PosterImage src={c.backdrop ?? c.poster} alt={c.title} className="h-full w-full object-top transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                  <div className="absolute inset-x-4 bottom-3.5">
                    <p className="font-display line-clamp-1 text-[17px] font-bold">{c.title}</p>
                    <p className="mt-1 flex items-center gap-3 text-xs text-ink/70">
                      {c.rating ? <span className="inline-flex items-center gap-1 text-accent"><Icon name="star" size={11} fill />{c.rating.toFixed(1)}</span> : null}
                      <span>{c.type === 'movie' ? 'Movie' : c.type === 'tv' ? 'Series' : 'Anime'}</span>
                      {c.year ? <span>{c.year}</span> : null}
                    </p>
                  </div>
                  <span className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-ink opacity-0 shadow-lg transition duration-300 group-hover:opacity-100"><Icon name="play" size={15} fill /></span>
                </Link>
              ))}
        </div>
        <Arrows by={by} />
      </div>
    </section>
  )
}
