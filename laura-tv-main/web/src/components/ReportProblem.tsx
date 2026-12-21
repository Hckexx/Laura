import { useState } from 'react'
import { Button } from './States'
import { sendRemoteReport } from '../lib/health'
import { toast } from '../lib/toast'

const REASONS = ['Does not load', 'Buffers a lot', 'No sound', 'Wrong video', 'Subtitles off'] as const

/** Small "Report a problem" control under the player. Goes to LauraAdmin > Reports. Sends title, server and reason only. */
export default function ReportProblem({ title, subtitle, mediaType, mediaId, server }: { title: string; subtitle?: string; mediaType: string; mediaId: number; server: string }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const send = async (reason: string) => {
    setBusy(true)
    const ok = await sendRemoteReport({ title, subtitle, mediaType, mediaId, server, reason })
    setBusy(false); setOpen(false)
    toast(ok ? 'Thanks, report sent' : 'Could not send the report', { kind: ok ? 'success' : 'error' })
  }
  return (
    <div>
      <button className="text-sm text-muted underline-offset-4 transition hover:text-ink hover:underline" onClick={() => setOpen((v) => !v)} aria-expanded={open}>Report a problem</button>
      {open ? (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {REASONS.map((r) => <Button key={r} size="sm" variant="glass" disabled={busy} onClick={() => void send(r)}>{r}</Button>)}
        </div>
      ) : null}
    </div>
  )
}
