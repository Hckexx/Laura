import { useEffect } from 'react'
import Icon from './Icon'

export default function Trailer({ videoKey, onClose }: { videoKey: string; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <div className="fade fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4" onClick={onClose}>
      <button aria-label="Close trailer" onClick={onClose} className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><Icon name="x" /></button>
      <div className="aspect-video w-full max-w-4xl overflow-hidden rounded-2xl bg-black ring-1 ring-line" onClick={(e) => e.stopPropagation()}>
        <iframe src={`https://www.youtube-nocookie.com/embed/${videoKey}?autoplay=1&rel=0`} title="Trailer" className="h-full w-full"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      </div>
    </div>
  )
}
