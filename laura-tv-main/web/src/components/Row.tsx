import { useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import Poster, { PosterSkeleton } from './Poster'
import type { Card } from '../lib/types'

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: { label: string; to: string } | ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="font-display flex items-center gap-3 text-[22px] font-bold text-ink sm:text-[26px]"><span className="h-6 w-1 rounded-full bg-accent" />{title}</h2>
        {subtitle ? <p className="mt-0.5 pl-4 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {action && typeof action === 'object' && 'to' in (action as object) ? (
        <Link to={(action as { to: string }).to} className="shrink-0 text-sm text-muted transition hover:text-accent">
          {(action as { label: string }).label}
        </Link>
      ) : (action as ReactNode)}
    </div>
  )
}

export default function Row({
  title, subtitle, cards, loading, action, renderExtra,
}: {
  title: string; subtitle?: string; cards?: Card[]; loading?: boolean
  action?: { label: string; to: string } | ReactNode
  renderExtra?: (c: Card) => { progress?: number; to?: string; badge?: string } | undefined
}) {
  const ref = useRef<HTMLDivElement>(null)
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: 'smooth' })
  if (!loading && (!cards || cards.length === 0)) return null

  return (
    <section className="group/row">
      <SectionHeader title={title} subtitle={subtitle} action={action} />
      <div className="relative">
        <div ref={ref} className="no-scrollbar -mx-4 flex snap-x gap-3.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <PosterSkeleton key={i} className="w-[132px] shrink-0 sm:w-[156px]" />)
            : cards!.map((c) => (
                <Poster key={`${c.type}-${c.id}`} card={c} className="w-[132px] shrink-0 snap-start sm:w-[156px]" {...(renderExtra?.(c) ?? {})} />
              ))}
        </div>
        <button onClick={() => scroll(-1)} aria-label="Scroll left"
          className="absolute -left-3 top-[28%] hidden h-10 w-10 items-center justify-center rounded-full bg-bg/90 text-ink opacity-0 ring-1 ring-line backdrop-blur transition hover:text-accent group-hover/row:opacity-100 lg:flex">
          <Icon name="left" />
        </button>
        <button onClick={() => scroll(1)} aria-label="Scroll right"
          className="absolute -right-3 top-[28%] hidden h-10 w-10 items-center justify-center rounded-full bg-bg/90 text-ink opacity-0 ring-1 ring-line backdrop-blur transition hover:text-accent group-hover/row:opacity-100 lg:flex">
          <Icon name="right" />
        </button>
      </div>
    </section>
  )
}

export function Grid({ cards, loading, count = 18 }: { cards?: Card[]; loading?: boolean; count?: number }) {
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
      {loading
        ? Array.from({ length: count }).map((_, i) => <PosterSkeleton key={i} />)
        : cards?.map((c) => <Poster key={`${c.type}-${c.id}`} card={c} />)}
    </div>
  )
}
