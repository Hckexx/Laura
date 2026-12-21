import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Logo from './Logo'
import SearchBox from './SearchBox'
import Icon, { type IconName } from './Icon'
import { Button } from './States'
import { avatarById, useProfile } from '../lib/library'
import { useInbox } from '../lib/inbox'
import { useServerStatus } from '../lib/status'
import { sendHeartbeat } from '../lib/cloud'
import { startSync } from '../lib/sync'
import { startHealth } from '../lib/health'
import { APP_VERSION } from '../lib/config'
import InstallPrompt from './InstallPrompt'

const links: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/home', label: 'Home', icon: 'home', end: true },
  { to: '/explore', label: 'Explore', icon: 'compass' },
  { to: '/movies', label: 'Movies', icon: 'film' },
  { to: '/tv', label: 'TV Shows', icon: 'tv' },
  { to: '/anime', label: 'Anime', icon: 'spark' },
  { to: '/library', label: 'Library', icon: 'bookmark' },
]

export function Avatar({ id, name, size = 32 }: { id: string; name: string; size?: number }) {
  const a = avatarById(id)
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, background: a.bg, color: a.fg, fontSize: size * 0.42 }}>
      {(name.trim()[0] ?? 'G').toUpperCase()}
    </span>
  )
}

function Bell() {
  const { items, unread, markAllRead } = useInbox()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        aria-label={unread ? `${unread} unread notices` : 'Notices'}
        onClick={() => { setOpen((o) => !o); if (!open) markAllRead() }}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-white/5 hover:text-ink"
      >
        <Icon name="bell" />
        {unread > 0 ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-bg" /> : null}
      </button>
      {open ? (
        <div className="rise absolute right-0 top-12 z-50 w-[min(92vw,360px)] overflow-hidden rounded-2xl bg-surface shadow-2xl shadow-black/60 ring-1 ring-line">
          <div className="border-b border-line px-4 py-3 text-sm font-semibold">Notices</div>
          <div className="thin-scroll max-h-[60vh] overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted">Nothing new. You're all caught up.</p>
            ) : items.map((a) => (
              <div key={a.id} className="border-b border-line/60 px-4 py-3.5 last:border-0">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${a.type === 'warning' ? 'bg-danger' : 'bg-accent'}`} />
                  <p className="text-sm font-medium">{a.title}</p>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{a.message}</p>
                <p className="mt-1.5 text-[11px] text-faint">{new Date(a.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const profile = useProfile()

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <header className="fixed inset-x-0 top-3 z-40 px-3 sm:px-5">
      <div className={`mx-auto flex h-14 max-w-[1400px] items-center gap-4 rounded-full pl-5 pr-2.5 ring-1 backdrop-blur-xl transition-all duration-300 ${scrolled ? 'bg-[#0f1216]/85 shadow-[0_14px_40px_-12px_rgba(0,0,0,0.9)] ring-white/10' : 'bg-black/25 ring-white/[0.08]'}`}>
        <Link to="/home" aria-label="LauraTV home"><Logo /></Link>
        <nav className="ml-3 hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}
              className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-medium transition ${isActive ? 'bg-accent/15 text-accent' : 'text-ink/75 hover:bg-white/5 hover:text-ink'}`}>
              {l.label}
            </NavLink>
          ))}
          <NavLink to="/" end className="rounded-full px-4 py-2 text-sm font-medium text-ink/75 transition hover:bg-white/5 hover:text-ink">About</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <div className="hidden sm:block"><SearchBox /></div>
          <Link to="/search" aria-label="Search" className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-white/5 hover:text-ink sm:hidden">
            <Icon name="search" />
          </Link>
          <Link to="/rooms" aria-label="Watch rooms" className="hidden h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-white/5 hover:text-ink md:flex">
            <Icon name="users" />
          </Link>
          <Bell />
          <Link to="/profile" aria-label="Profile" className="ml-1 rounded-full ring-1 ring-white/10 transition hover:ring-accent/60">
            <Avatar id={profile.avatar} name={profile.name} size={36} />
          </Link>
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  return (
    <nav className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-full border border-line bg-surface/85 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl lg:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="grid grid-cols-6 gap-0.5">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-medium transition ${isActive ? 'bg-accent/15 text-accent' : 'text-muted active:bg-surface-2'}`}>
            <Icon name={l.icon} size={20} />
            {l.label.replace(' Shows', '')}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function ScrollTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const f = () => setShow(window.scrollY > 900)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  if (!show) return null
  return (
    <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top"
      className="fade fixed bottom-24 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-ink shadow-xl ring-1 ring-line transition hover:text-accent lg:bottom-8 lg:right-6">
      <Icon name="up" size={20} />
    </button>
  )
}

function Notices() {
  const { banner, dismiss } = useInbox()
  const { online } = useServerStatus()
  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
      {!online ? (
        <div className="mb-3 flex items-center gap-2.5 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger ring-1 ring-danger/25">
          <Icon name="wifi" size={18} /> You're offline. Saved lists still work, but nothing new will load.
        </div>
      ) : null}
      {banner ? (
        <div className="mb-3 flex items-start gap-3 rounded-xl bg-surface px-4 py-3 ring-1 ring-line">
          <Icon name={banner.type === 'warning' ? 'alert' : 'info'} size={18} className={`mt-0.5 shrink-0 ${banner.type === 'warning' ? 'text-danger' : 'text-accent'}`} />
          <p className="flex-1 text-sm leading-relaxed"><span className="font-medium">{banner.title}</span> <span className="text-muted">{banner.message}</span></p>
          <button onClick={() => dismiss(banner.id)} aria-label="Dismiss" className="text-muted hover:text-ink"><Icon name="x" size={17} /></button>
        </div>
      ) : null}
    </div>
  )
}

const pad2 = (n: number) => String(n).padStart(2, '0')

export function Maintenance({ title, message, endsAt }: { title: string; message: string; endsAt?: string | null }) {
  const qc = useQueryClient()
  const [now, setNow] = useState(() => Date.now())
  const [checking, setChecking] = useState(false)
  const [next, setNext] = useState(45)
  const nextRef = useRef(45)

  const recheck = useCallback(() => {
    setChecking(true)
    nextRef.current = 45; setNext(45)
    qc.refetchQueries({ queryKey: ['announcements'] }).finally(() => setChecking(false))
  }, [qc])

  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now())
      nextRef.current -= 1
      if (nextRef.current <= 0) recheck(); else setNext(nextRef.current)
    }, 1000)
    return () => clearInterval(t)
  }, [recheck])

  const end = endsAt ? new Date(endsAt).getTime() : NaN
  const left = Number.isFinite(end) ? Math.max(0, end - now) : null
  const h = left !== null ? Math.floor(left / 3_600_000) : 0
  const m = left !== null ? Math.floor((left % 3_600_000) / 60_000) : 0
  const sec = left !== null ? Math.floor((left % 60_000) / 1000) : 0

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-16 text-center">
      <div className="glow-top pointer-events-none absolute inset-x-0 top-0 h-80" />
      <Logo size={34} />
      <span className="mt-12 inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-[13px] text-muted ring-1 ring-line">
        <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-accent" /></span>
        Maintenance in progress
      </span>
      <h1 className="font-display mt-6 max-w-xl text-4xl font-bold leading-[1.05] sm:text-5xl">{title || 'Back soon'}</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{message || 'LauraTV is down for a short maintenance. Please check back in a little while.'}</p>

      {left !== null ? (
        <div className="mt-9 rounded-2xl bg-surface px-7 py-5 ring-1 ring-line">
          {left > 0 ? (
            <>
              <p className="font-display text-4xl font-bold tabular-nums tracking-tight">{pad2(h)}<span className="text-faint">:</span>{pad2(m)}<span className="text-faint">:</span>{pad2(sec)}</p>
              <p className="mt-1.5 text-[13px] text-muted">Back around {new Date(end).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>
            </>
          ) : (
            <p className="text-[15px] text-muted">Almost there. Checking again shortly.</p>
          )}
        </div>
      ) : null}

      <Button className="mt-8" variant="soft" onClick={recheck} disabled={checking}>
        <Icon name="refresh" size={16} className={checking ? 'animate-spin' : ''} /> {checking ? 'Checking…' : 'Check again'}
      </Button>
      <p className="mt-4 text-xs text-faint">Checking again automatically in {next}s. Your list and history stay on this device.</p>
    </div>
  )
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-line pb-24 lg:pb-0">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:items-start">
        <div className="max-w-xl">
          <Logo size={26} />
          <p className="mt-4 text-[13px] leading-relaxed text-faint">
            LauraTV does not host or upload any video. Titles and artwork come from TMDB and MyAnimeList; playback is provided by third-party servers.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted">
          <Link to="/#app" className="transition hover:text-accent">Android app</Link>
          <Link to="/rooms" className="transition hover:text-accent">Watch rooms</Link>
          <Link to="/library" className="transition hover:text-accent">Library</Link>
          <Link to="/" className="transition hover:text-accent">About</Link>
          <Link to="/legal/copyright" className="transition hover:text-accent">Copyright</Link>
          <Link to="/legal/terms" className="transition hover:text-accent">Terms</Link>
          <Link to="/legal/privacy" className="transition hover:text-accent">Privacy</Link>
        </nav>
      </div>
      <p className="mx-auto max-w-[1400px] px-4 pb-8 text-xs text-faint sm:px-6">© 2026 LauraTV  /  v{APP_VERSION}</p>
    </footer>
  )
}

export default function Layout() {
  const { maintenance } = useInbox()
  const loc = useLocation()

  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => {
    sendHeartbeat()
    const t = setInterval(sendHeartbeat, 10 * 60_000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    const stopSync = startSync()
    const stopHealth = startHealth()
    return () => { stopSync(); stopHealth() }
  }, [])

  if (maintenance) return <Maintenance title={maintenance.title} message={maintenance.message} endsAt={maintenance.ends_at} />

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 pt-16">
        <Notices />
        <InstallPrompt />
        <Outlet />
      </main>
      <Footer />
      <ScrollTop />
      <BottomNav />
    </div>
  )
}
