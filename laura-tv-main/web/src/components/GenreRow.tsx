import Row from './Row'
import InView from './InView'
import { discoverFiltered } from '../lib/api'
import { discoverParams, type Category } from '../lib/categories'
import { useCards } from '../lib/queries'

function Inner({ c }: { c: Category }) {
  const kind = c.movie ? 'movie' : 'tv'
  const q = useCards(['genre-row', c.slug, kind], () => discoverFiltered(kind, discoverParams((c.movie ?? c.tv)!, kind, 'popular', 1)), kind)
  if (q.isError) return null
  return <Row title={c.name} subtitle={c.tagline} cards={q.data} loading={q.isLoading} action={{ label: 'See all', to: `/explore/${c.slug}` }} />
}

/** A poster row for one category that only loads when scrolled near. */
export default function GenreRow({ c }: { c: Category }) {
  return <InView><Inner c={c} /></InView>
}
