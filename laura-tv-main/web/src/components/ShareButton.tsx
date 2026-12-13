import { useState } from 'react'
import Icon from './Icon'
import { btn } from './States'
import { toast } from '../lib/toast'

export default function ShareButton({ title }: { title?: string }) {
  const [done, setDone] = useState(false)
  const share = async () => {
    const url = location.href
    try {
      if (navigator.share) { await navigator.share({ title, url }); return }
      await navigator.clipboard.writeText(url)
      setDone(true); toast('Link copied'); setTimeout(() => setDone(false), 1600)
    } catch { /* cancelled */ }
  }
  return (
    <button onClick={share} aria-label="Share" title={done ? 'Link copied' : 'Share'} className={btn(done ? 'on' : 'glass', 'lg', true)}>
      <Icon name={done ? 'check' : 'link'} size={18} />
    </button>
  )
}
