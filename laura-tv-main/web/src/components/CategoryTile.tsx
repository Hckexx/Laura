import { Link } from 'react-router-dom'
import type { Category } from '../lib/categories'
import Icon from './Icon'

/** A tinted tile for one category. The hue comes from the category, so the grid reads as a palette, not a wall of boxes. */
export default function CategoryTile({ c, compact = false }: { c: Category; compact?: boolean }) {
  return (
    <Link
      to={`/explore/${c.slug}`}
      className={`lift group relative flex shrink-0 overflow-hidden rounded-2xl ring-1 ${compact ? 'h-[92px] w-[190px] p-4' : 'min-h-[120px] p-5 sm:min-h-[138px]'}`}
      style={{
        background: `linear-gradient(140deg, hsl(${c.hue} 34% 21%), hsl(${c.hue} 28% 11%) 70%)`,
        boxShadow: `inset 0 0 0 1px hsl(${c.hue} 40% 45% / .22)`,
      }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-5 -right-3 opacity-[.13] transition duration-500 group-hover:scale-110 group-hover:opacity-[.22]"
        style={{ color: `hsl(${c.hue} 70% 75%)` }}
      >
        <Icon name={c.icon} size={compact ? 84 : 112} strokeWidth={1.4} />
      </span>
      <span className="relative flex flex-col justify-end">
        <span className="font-display text-[17px] font-bold leading-tight sm:text-lg">{c.name}</span>
        {!compact ? <span className="mt-1 text-[13px] leading-snug text-ink/60">{c.tagline}</span> : null}
      </span>
    </Link>
  )
}
