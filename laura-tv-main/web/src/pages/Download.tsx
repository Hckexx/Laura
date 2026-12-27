import { useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import { btn } from '../components/States'
import { formatBytes, useRelease } from '../lib/release'
import { useTitle } from '../lib/hooks'

/** Landing page for "Update" in the apps: a branded page on this site with one clear download button. */
export default function Download() {
  useTitle('Download LauraTV')
  const [params] = useSearchParams()
  const platform = params.get('p') === 'tv' ? 'tv' : 'android'
  const { data: r, isLoading } = useRelease(platform)
  const version = r?.version ? `v${r.version.replace(/^v/i, '')}` : ''
  const size = formatBytes(r?.sizeBytes)
  const notes = r?.notes?.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 8) ?? []
  const label = platform === 'tv' ? 'LauraTV for TV' : 'LauraTV for Android'

  return (
    <div className="glow-top flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-7 text-center sm:p-9">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-6 font-display text-2xl font-bold">{label}</h1>
        <p className="mt-1 text-sm text-muted">{version ? `Latest version ${version}` : 'Checking for the latest version…'}{size ? ` · ${size}` : ''}</p>

        <div className="mt-6">
          {r ? (
            <a href={r.url} download className={btn('primary', 'lg')}><Icon name="download" size={18} /> Download update</a>
          ) : (
            <span className={`${btn('glass', 'lg')} cursor-default opacity-60`}>{isLoading ? 'Checking…' : 'No download available right now'}</span>
          )}
        </div>

        {notes.length > 0 ? (
          <div className="mt-6 rounded-2xl bg-white/[0.04] p-4 text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">What’s new</p>
            <ul className="mt-2 space-y-1.5 text-sm text-muted">
              {notes.map((n, i) => <li key={i}>{n.replace(/^[-•*]\s*/, '')}</li>)}
            </ul>
          </div>
        ) : null}

        <ol className="mt-6 space-y-1.5 text-left text-sm text-muted">
          <li>1. Tap <b className="text-ink">Download update</b> and wait for the file.</li>
          <li>2. Open the file. If Android asks, allow installs from your browser.</li>
          <li>3. Tap <b className="text-ink">Update</b>. Your list and progress stay.</li>
        </ol>
      </div>
    </div>
  )
}
