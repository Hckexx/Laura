import type { ReactNode } from 'react'
import Icon from './Icon'
import { PosterImage } from './Poster'
import TrailerPreview from './TrailerPreview'

export default function InfoHero({
  backdrop, poster, title, subtitle, tagline, rating, meta, genres, overview, actions, blurBackdrop = false, previewKey,
}: {
  backdrop: string | null; poster: string | null; title: string; subtitle?: string; tagline?: string
  rating?: number; meta: (string | undefined | null | false)[]; genres?: string[]; overview?: string; actions: ReactNode; blurBackdrop?: boolean; previewKey?: string | null
}) {
  const facts = meta.filter(Boolean) as string[]
  return (
    <header className="relative isolate -mt-16 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        {backdrop ? <img src={backdrop} alt="" className={`h-full w-full object-cover object-[50%_18%] ${blurBackdrop ? 'scale-110 blur-sm' : ''}`} /> : <div className="h-full w-full bg-surface" />}
        {previewKey ? <TrailerPreview videoKey={previewKey} /> : null}
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/80 to-bg/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/60 to-transparent" />
      </div>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-8 px-4 pb-10 pt-32 sm:px-6 md:flex-row md:items-end md:gap-12 md:pb-14 md:pt-44">
        <div className="mx-auto w-40 shrink-0 md:mx-0 md:w-[270px]">
          <div className="aspect-[2/3] overflow-hidden rounded-[1.4rem] bg-surface shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/15">
            <PosterImage src={poster} alt={title} className="h-full w-full" />
          </div>
        </div>

        <div className="min-w-0 flex-1 text-center md:text-left">
          <h1 className="font-display text-[34px] font-bold leading-[1.02] sm:text-5xl lg:text-[64px]">{title}</h1>
          {subtitle ? <p className="mt-2 text-sm text-muted">{subtitle}</p> : null}
          {tagline ? <p className="mt-3 text-[16px] text-ink/60">{tagline}</p> : null}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[14.5px] text-ink/75 md:justify-start">
            {rating ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 font-semibold text-accent ring-1 ring-accent/30">
                <Icon name="star" size={14} fill />{rating.toFixed(1)}
              </span>
            ) : null}
            {facts.map((f, i) => (
              <span key={i} className="inline-flex items-center gap-4">
                {i > 0 || rating ? <i className="hidden h-3.5 w-px bg-white/20 sm:block" /> : null}
                {f}
              </span>
            ))}
          </div>

          {genres?.length ? (
            <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
              {genres.map((g) => <span key={g} className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-[13px] text-ink/80 ring-1 ring-white/10">{g}</span>)}
            </div>
          ) : null}

          {overview ? <p className="mx-auto mt-5 max-w-[680px] text-[15.5px] leading-[1.7] text-ink/75 md:mx-0">{overview}</p> : null}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">{actions}</div>
        </div>
      </div>
    </header>
  )
}
