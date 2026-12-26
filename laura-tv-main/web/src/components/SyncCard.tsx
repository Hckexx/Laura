import { useState } from 'react'
import Icon from './Icon'
import { Button } from './States'
import { cleanSyncCode, createSyncCode, formatSyncCode, joinSyncCode, leaveSync, syncNow, useSync } from '../lib/sync'
import { setAutoSwitch, useAutoSwitch } from '../lib/health'
import { setPreviewEnabled, usePreviewEnabled } from '../lib/preview'
import { toast } from '../lib/toast'
import { hasSupabase } from '../lib/config'

/** Same code on phone, TV and website = same Continue Watching and My List. */
export default function SyncCard() {
  const s = useSync()
  const auto = useAutoSwitch()
  const preview = usePreviewEnabled()
  const [entry, setEntry] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.') } finally { setBusy(false) } }
  const copy = async () => { try { await navigator.clipboard.writeText(s.code ?? ''); toast('Code copied') } catch { toast('Could not copy', { kind: 'error' }) } }
  const when = s.lastSyncAt ? new Date(s.lastSyncAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null

  return (
    <section className="mt-5 rounded-3xl border border-line bg-surface p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon name="refresh" size={20} /></span>
        <div>
          <h2 className="font-display text-lg font-bold">Sync with phone and TV</h2>
          <p className="mt-0.5 text-sm text-muted">Use one code everywhere to keep Continue Watching and My List the same. No account needed.</p>
        </div>
      </div>

      {!hasSupabase ? <p className="mt-4 text-sm text-muted">Sync is not set up on this site yet.</p> : s.code ? (
        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Your sync code</p>
          <p className="font-display mt-1 text-2xl font-bold tracking-[0.18em] sm:text-3xl">{formatSyncCode(s.code)}</p>
          <p className="mt-1.5 text-xs text-muted">Anyone with this code can see your list and progress. Share it only with your own devices.</p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Button size="sm" variant="glass" onClick={copy}>Copy code</Button>
            <Button size="sm" disabled={busy || s.status === 'syncing'} onClick={() => void syncNow()}>{s.status === 'syncing' ? 'Syncing…' : 'Sync now'}</Button>
            <Button size="sm" variant="ghost" onClick={() => { if (window.confirm('Stop syncing on this browser? Your list stays here.')) leaveSync() }}>Stop syncing</Button>
          </div>
          <p className="mt-3 text-xs text-muted">{s.status === 'error' ? s.message : when ? `Last synced at ${when}` : 'Not synced yet'}</p>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium">Start syncing</p>
            <p className="mt-1 text-xs text-muted">Makes a new code. Enter it on your other devices.</p>
            <Button className="mt-3" size="sm" disabled={busy} onClick={() => void run(async () => { await createSyncCode() })}>Create a code</Button>
          </div>
          <div>
            <p className="text-sm font-medium">Already have a code?</p>
            <div className="mt-3 flex gap-2">
              <input value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="XXXX-XXXX-XXXX" maxLength={20} aria-label="Sync code" autoCapitalize="characters" spellCheck={false}
                className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm uppercase tracking-widest outline-none focus:border-accent" />
              <Button size="sm" disabled={busy || cleanSyncCode(entry).length < 12} onClick={() => void run(() => joinSyncCode(entry))}>Join</Button>
            </div>
          </div>
        </div>
      )}
      {err ? <p className="mt-3 text-sm text-red-400" role="alert">{err}</p> : null}

      <label className="mt-6 flex cursor-pointer items-center justify-between gap-4 border-t border-line pt-5">
        <span>
          <span className="block text-sm font-medium">Switch server automatically</span>
          <span className="block text-xs text-muted">If a server does not start, try the next one.</span>
        </span>
        <input type="checkbox" checked={auto} onChange={(e) => setAutoSwitch(e.target.checked)} className="h-5 w-5 accent-[var(--accent,#e5b869)]" />
      </label>

      <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 border-t border-line pt-5">
        <span>
          <span className="block text-sm font-medium">Play trailers automatically</span>
          <span className="block text-xs text-muted">A quiet trailer plays behind movie and series pages. Muted until you unmute.</span>
        </span>
        <input type="checkbox" checked={preview} onChange={(e) => setPreviewEnabled(e.target.checked)} className="h-5 w-5 accent-[var(--accent,#e5b869)]" />
      </label>
    </section>
  )
}
