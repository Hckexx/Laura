import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import Icon from './Icon'
import { dismissToast, useToasts } from '../lib/toast'
import { useServerStatus } from '../lib/status'
import { warmUp } from '../lib/http'

/** The loading toast: slow (with a timer) or couldn't load (with Retry). Server details go to LauraAdmin, not to viewers. */
function ServerToast() {
  const { waking, ready, failed, online } = useServerStatus()
  const qc = useQueryClient()
  const [secs, setSecs] = useState(0)

  useEffect(() => {
    if (!waking) { setSecs(0); return }
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [waking])

  if (!online) return null
  // A recovered connection needs no announcement.
  if (!waking && !failed) return null

  const tone = failed ? 'text-danger' : 'text-accent'
  return (
    <div className="rise pointer-events-auto flex w-[min(92vw,400px)] items-center gap-4 rounded-2xl bg-[#14171c]/95 p-4 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.95)] ring-1 ring-white/10 backdrop-blur-xl" role="status" aria-live="polite">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${failed ? 'bg-danger/15' : ready ? 'bg-emerald-400/15' : 'bg-accent/15'} ${tone}`}>
        {waking ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
          : ready ? <Icon name="check" size={20} className="text-emerald-300" /> : <Icon name="alert" size={20} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-semibold">
          {waking ? 'Slow connection' : ready ? 'Back to normal' : 'Couldn\u2019t load'}
          {waking ? <span className="ml-2 font-normal text-faint">{secs}s</span> : null}
        </p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-muted">
          {waking ? 'Loading is taking longer than usual. Hang on.' : ready ? 'Everything should load now.' : 'Check your connection, then try again.'}
        </p>
      </div>
      {failed ? (
        <button onClick={() => { warmUp(); qc.refetchQueries({ type: 'active' }) }} className="btn btn-glass btn-sm">Retry</button>
      ) : null}
    </div>
  )
}

export default function ToastHost() {
  const toasts = useToasts()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-3 px-4 lg:bottom-8">
      <ServerToast />
      {toasts.map((t) => (
        <div key={t.id} className="rise pointer-events-auto flex min-w-[220px] max-w-[92vw] items-center gap-3 rounded-full bg-[#14171c]/95 py-3 pl-4 pr-3 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.95)] ring-1 ring-white/10 backdrop-blur-xl" role="status">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full ${t.kind === 'error' ? 'bg-danger/15 text-danger' : 'bg-accent/15 text-accent'}`}>
            <Icon name={t.kind === 'error' ? 'alert' : t.kind === 'info' ? 'info' : 'check'} size={15} />
          </span>
          <span className="text-sm font-medium">{t.title}</span>
          {t.text ? <span className="hidden text-[13px] text-muted sm:inline">{t.text}</span> : null}
          <button onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-white/10 hover:text-ink"><Icon name="x" size={14} /></button>
        </div>
      ))}
    </div>
  )
}
