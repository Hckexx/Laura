import { fetchRemoteConfig } from './remote'

/**
 * A speed bump, not a lock. Anyone determined can still read the page, and nothing secret lives in it
 * (access is enforced by the database rules). It just sends casual DevTools users to a joke page.
 * Turn it off remotely with `devtools_guard: false` in LauraAdmin, or locally with ?dev=1.
 */
const BYPASS = 'lauratv.dev'

function bypassed(): boolean {
  try {
    const flag = new URL(location.href).searchParams.get('dev')
    if (flag === '1') localStorage.setItem(BYPASS, '1')
    if (flag === '0') localStorage.removeItem(BYPASS)
    return localStorage.getItem(BYPASS) === '1'
  } catch { return false }
}

const local = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || location.hostname.endsWith('.local')

function trip() {
  try { sessionStorage.setItem('lauratv.from', location.pathname + location.search) } catch { /* ignore */ }
  location.replace('/nothing-here.html')
}

/** `debugger` only stalls the page while DevTools is open, so a long pause means someone is looking. */
function devtoolsOpen(): boolean {
  const t = performance.now()
  try { new Function('debugger')() } catch { return false }
  return performance.now() - t > 120
}

export async function startGuard() {
  if (typeof window === 'undefined' || local() || bypassed()) return
  const cfg = await fetchRemoteConfig()
  if (!cfg.devtoolsGuard) return

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase()
    const mod = e.ctrlKey || e.metaKey
    if (e.key === 'F12' || (mod && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.metaKey && e.altKey && ['i', 'j', 'u', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
      e.preventDefault()
      trip()
    }
  }, true)

  // Phones and tablets have no DevTools to speak of; skip the timer there.
  if (!matchMedia('(pointer: coarse)').matches) {
    window.setInterval(() => { if (document.visibilityState === 'visible' && devtoolsOpen()) trip() }, 2000)
  }

  try {
    console.log('%cHey 👀', 'font:700 28px system-ui;color:#e5b869')
    console.log('%cNothing to see here. Go watch a movie.', 'font:14px system-ui;color:#9aa0a6')
  } catch { /* ignore */ }
}
