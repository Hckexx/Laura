import { myList, watchLater } from '../lib/library'
import type { Card } from '../lib/types'
import Icon from './Icon'
import { btn } from './States'
import { toast } from '../lib/toast'

export default function SaveButtons({ card, size = 'lg' }: { card: Card; size?: 'lg' | 'md' }) {
  const list = myList.use()
  const later = watchLater.use()
  const inList = list.some((i) => i.mediaId === card.id && i.mediaType === card.type)
  const inLater = later.some((i) => i.mediaId === card.id && i.mediaType === card.type)
  const item = { mediaId: card.id, mediaType: card.type, title: card.title, poster: card.poster, year: card.year }
  return (
    <>
      <button onClick={() => { myList.toggle(item); toast(inList ? 'Removed from My List' : 'Added to My List') }} aria-pressed={inList} className={btn(inList ? 'on' : 'glass', size)}>
        <Icon name={inList ? 'check' : 'plus'} size={18} /> {inList ? 'In My List' : 'My List'}
      </button>
      <button onClick={() => { watchLater.toggle(item); toast(inLater ? 'Removed from Watch later' : 'Saved for later') }} aria-pressed={inLater} className={btn(inLater ? 'on' : 'glass', size)}>
        <Icon name="clock" size={18} /> {inLater ? 'Saved' : 'Watch later'}
      </button>
    </>
  )
}
