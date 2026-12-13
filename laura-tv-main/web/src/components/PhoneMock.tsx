import Icon from './Icon'
import type { Card } from '../lib/types'

/** A phone built from real trending artwork, so the About page shows the actual feel of the app. */
export default function PhoneMock({ cards }: { cards: Card[] }) {
  const withBackdrop = cards.filter((c) => c.backdrop)
  const hero = withBackdrop[0]
  const posters = cards.filter((c) => c.poster && c !== hero).slice(0, 6)
  const resume = withBackdrop[1] ?? hero

  return (
    <div className="relative mx-auto w-[272px] sm:w-[300px]">
      <div className="pointer-events-none absolute -inset-16 rounded-full bg-accent/[0.09] blur-3xl" />
      <div className="relative aspect-[9/18.6] rounded-[46px] bg-[#050607] p-[9px] shadow-[0_50px_120px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.14)]">
        <div className="relative h-full overflow-hidden rounded-[38px] bg-bg">
          {/* island */}
          <div className="absolute left-1/2 top-2.5 z-20 h-[18px] w-20 -translate-x-1/2 rounded-full bg-black" />

          {/* hero */}
          <div className="relative h-[46%]">
            {hero?.backdrop ? <img src={hero.backdrop} alt="" className="h-full w-full object-cover" /> : <div className="skeleton h-full w-full" />}
            <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-black/20" />
            <div className="absolute inset-x-4 bottom-3">
              <p className="font-display line-clamp-2 text-[19px] font-extrabold leading-[1.05]">{hero?.title ?? ' '}</p>
              <div className="mt-2.5 flex gap-2">
                <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent px-3 text-[11px] font-bold text-accent-ink"><Icon name="play" size={10} fill /> Play</span>
                <span className="inline-flex h-7 items-center rounded-full bg-white/10 px-3 text-[11px] font-semibold">Details</span>
              </div>
            </div>
          </div>

          {/* rows */}
          <div className="px-4 pt-3.5">
            <p className="font-display text-[13px] font-bold">Trending now</p>
            <div className="mt-2 flex gap-2 overflow-hidden">
              {posters.slice(0, 4).map((c) => (
                <img key={c.id} src={c.poster ?? ''} alt="" className="aspect-[2/3] w-[23%] shrink-0 rounded-lg object-cover ring-1 ring-white/10" />
              ))}
            </div>

            <p className="font-display mt-3.5 text-[13px] font-bold">Continue watching</p>
            <div className="relative mt-2 aspect-[16/8] overflow-hidden rounded-xl ring-1 ring-white/10">
              {resume?.backdrop ? <img src={resume.backdrop} alt="" className="h-full w-full object-cover" /> : <div className="skeleton h-full w-full" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-transparent" />
              <p className="absolute bottom-2.5 left-3 right-3 line-clamp-1 text-[11px] font-semibold">{resume?.title}</p>
              <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/60"><div className="h-full w-[62%] bg-accent" /></div>
            </div>
          </div>

          {/* tab bar */}
          <div className="absolute inset-x-0 bottom-0 flex justify-around border-t border-white/10 bg-bg/95 px-3 pb-3 pt-2.5 backdrop-blur">
            {(['home', 'film', 'tv', 'spark', 'bookmark'] as const).map((n, i) => (
              <Icon key={n} name={n} size={17} className={i === 0 ? 'text-accent' : 'text-faint'} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
