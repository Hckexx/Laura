import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { getPreviewSound, previewAllowed, setPreviewSound, usePreviewEnabled } from '../lib/preview'

const post = (frame: HTMLIFrameElement | null, func: string) => {
  try { frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*') } catch { /* ignore */ }
}

/**
 * Quiet trailer behind the page header, like the TV app: starts after a short pause, muted, fades in over
 * the still image, pauses when scrolled out of view. Has a mute button. Off for reduced motion / data saver.
 */
export default function TrailerPreview({ videoKey }: { videoKey: string }) {
  const enabled = usePreviewEnabled()
  const wrap = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const [go, setGo] = useState(false)
  const [ready, setReady] = useState(false)
  const [muted, setMuted] = useState(true)
  const allowed = enabled && previewAllowed()

  useEffect(() => {
    setGo(false); setReady(false); setMuted(true)
    if (!allowed) return
    const t = setTimeout(() => setGo(true), 2000)
    return () => clearTimeout(t)
  }, [videoKey, allowed])

  // Pause when the header is off screen (or the tab is hidden), resume when it comes back.
  useEffect(() => {
    if (!go || !wrap.current) return
    let visible = true
    const apply = () => post(frame.current, visible && !document.hidden ? 'playVideo' : 'pauseVideo')
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; apply() }, { threshold: 0.2 })
    io.observe(wrap.current)
    document.addEventListener('visibilitychange', apply)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', apply) }
  }, [go])

  if (!allowed) return null
  const src = `https://www.youtube-nocookie.com/embed/${videoKey}?autoplay=1&mute=1&controls=0&loop=1&playlist=${videoKey}&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1`

  return (
    <div ref={wrap} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden={!ready}>
      {go ? (
        <iframe ref={frame} src={src} title="Trailer preview" tabIndex={-1}
          allow="autoplay; encrypted-media; picture-in-picture"
          onLoad={() => setTimeout(() => {
            setReady(true)
            if (getPreviewSound()) { post(frame.current, 'unMute'); setMuted(false) }
          }, 1200)}
          className={`absolute left-1/2 top-1/2 h-full w-full -translate-x-1/2 -translate-y-1/2 scale-[1.45] border-0 transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`} />
      ) : null}
      {ready ? (
        <button type="button" onClick={() => { const next = !muted; setMuted(next); setPreviewSound(!next); post(frame.current, next ? 'mute' : 'unMute') }}
          aria-label={muted ? 'Unmute trailer' : 'Mute trailer'}
          className="pointer-events-auto absolute bottom-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 ring-1 ring-white/20 backdrop-blur hover:bg-black/75 md:bottom-6 md:right-6">
          <Icon name={muted ? 'volume-off' : 'volume'} size={18} />
        </button>
      ) : null}
    </div>
  )
}
