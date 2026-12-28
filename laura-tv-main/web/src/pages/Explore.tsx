import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import CategoryTile from '../components/CategoryTile'
import Icon from '../components/Icon'
import { discoverFiltered, detailPath } from '../lib/api'
import { categories, discoverParams } from '../lib/categories'
import { useTitle } from '../lib/hooks'
import { toast } from '../lib/toast'

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

export default function Explore() {
  useTitle('Explore')
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [params] = useSearchParams()
  const auto = useRef(false)

  const surprise = async () => {
    if (busy) return
    setBusy(true)
    try {
      const c = pick(categories.filter((x) => x.movie))
      const list = await discoverFiltered('movie', discoverParams(c.movie!, 'movie', 'gems', 1 + Math.floor(Math.random() * 3)))
      const m = pick(list.filter((x: { id?: number }) => x.id))
      if (!m) throw new Error('empty')
      navigate(detailPath('movie', m.id))
    } catch {
      toast('Could not pick one', { kind: 'error', text: 'The server may still be waking up. Try again in a moment.' })
    } finally { setBusy(false) }
  }
  useEffect(() => {
    if (params.get('surprise') && !auto.current) { auto.current = true; void surprise() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-6 pt-8 sm:px-6 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Explore</h1>
          <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">Pick a mood or a genre. Each one has movies and series, sorted the way you like.</p>
        </div>
        <button onClick={surprise} disabled={busy} className="btn btn-glass btn-lg">
          <Icon name="dice" size={18} /> {busy ? 'Picking…' : 'Surprise me'}
        </button>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {categories.map((c) => <CategoryTile key={c.slug} c={c} />)}
        <Link to="/anime" className="lift group relative flex min-h-[120px] overflow-hidden rounded-2xl bg-surface p-5 ring-1 ring-line sm:min-h-[138px]">
          <span className="relative flex flex-col justify-end">
            <span className="font-display text-[17px] font-bold sm:text-lg">Anime</span>
            <span className="mt-1 text-[13px] text-ink/60">Airing now, top ranked, schedule</span>
          </span>
        </Link>
      </div>
    </div>
  )
}
