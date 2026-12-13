import { useSearchParams } from 'react-router-dom'
import { Grid } from '../components/Row'
import ContinueRow from '../components/ContinueRow'
import { Empty } from '../components/States'
import Icon from '../components/Icon'
import { myList, useHistory, watchLater } from '../lib/library'
import { useTitle } from '../lib/hooks'
import type { Card } from '../lib/types'

export default function Library() {
  useTitle('Library')
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'later' ? 'later' : 'list'
  const list = myList.use()
  const later = watchLater.use()
  const history = useHistory()
  const store = tab === 'list' ? myList : watchLater
  const items = tab === 'list' ? list : later
  const cards: Card[] = items.map((s) => ({ type: s.mediaType, id: s.mediaId, title: s.title, poster: s.poster, year: s.year }))

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-8 sm:px-6">
      <h1 className="font-display text-4xl font-bold">Library</h1>
      {history.length > 0 ? <ContinueRow /> : null}
      <section>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex gap-2">
            {([['list', 'My List'], ['later', 'Watch later']] as const).map(([id, label]) => (
              <button key={id} onClick={() => setParams(id === 'later' ? { tab: 'later' } : {})} aria-pressed={tab === id} className="chip">
                {label} <span className="ml-1 opacity-60">{(id === 'list' ? list : later).length}</span>
              </button>
            ))}
          </div>
          {items.length > 0 ? (
            <button onClick={() => { if (confirm('Remove everything from this list?')) store.clear() }} className="btn btn-ghost btn-sm">
              <Icon name="trash" size={15} /> Clear
            </button>
          ) : null}
        </div>
        {cards.length === 0 ? (
          <Empty icon={tab === 'list' ? 'bookmark' : 'clock'} title={tab === 'list' ? 'Your list is empty' : 'Nothing saved for later'}
            text="Open any title and use the buttons next to Play to save it here." />
        ) : <Grid cards={cards} />}
      </section>
    </div>
  )
}
