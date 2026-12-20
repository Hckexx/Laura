import { useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Icon, { type IconName } from '../components/Icon'
import Logo from '../components/Logo'
import SearchBox from '../components/SearchBox'
import PhoneMock from '../components/PhoneMock'
import Row from '../components/Row'
import { btn } from '../components/States'
import { fetchTrending } from '../lib/api'
import { useCards } from '../lib/queries'
import { formatBytes, isAndroid, useRelease } from '../lib/release'
import { useTitle } from '../lib/hooks'
import { OWNER } from '../lib/about'
import { InstallSteps } from '../components/InstallPrompt'
import { useInstall } from '../lib/install'

const nav = [
  { to: '/home', label: 'Home' },
  { to: '/library', label: 'My List' },
  { to: '/rooms', label: 'Watch Together' },
  { to: '/', label: 'About', end: true },
]

const features: { icon: IconName; title: string; text: string }[] = [
  { icon: 'film', title: 'Cinematic discovery', text: 'Movies, series and anime with full cast, trailers, seasons and release details in one catalogue.' },
  { icon: 'users', title: 'Watch rooms', text: 'Start a room, share a six-character code, and chat while everyone watches the same title.' },
  { icon: 'spark', title: 'Anime that maps itself', text: 'Pick an anime from MyAnimeList and LauraTV works out the right stream and episode for you.' },
  { icon: 'swap', title: 'Nine servers', text: 'A slow server? Switch in one tap, or turn the pop-up shield off. LauraTV remembers what worked.' },
]

export default function Landing() {
  useTitle('About')
  const { hash } = useLocation()
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView() }, [hash])
  const trending = useCards(['trending', 'movies'], () => fetchTrending('movies'), 'movie')
  const release = useRelease()
  const inst = useInstall()
  const tvRelease = useRelease('tv')
  const tv = tvRelease.data
  const tvVersion = tv?.version ? `v${tv.version.replace(/^v/i, '')}` : ''
  const r = release.data
  const version = r?.version ? `v${r.version.replace(/^v/i, '')}` : ''
  const size = formatBytes(r?.sizeBytes)
  const updated = r?.date ? new Date(r.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : undefined

  const downloadBtn = (size_: 'lg' | 'md' = 'lg') =>
    r ? (
      <a href={r.url} download className={btn('primary', size_)}><Icon name="download" size={18} /> Download LauraTV{version ? ` ${version}` : ''}</a>
    ) : (
      <span className={`${btn('glass', size_)} cursor-default opacity-60`}><Icon name="download" size={18} /> {release.isLoading ? 'Checking for the app…' : 'Android app coming soon'}</span>
    )

  return (
    <div className="glow-top min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-6 px-5 sm:px-8">
          <Link to="/" aria-label="LauraTV"><Logo /></Link>
          <nav className="mx-auto hidden items-center gap-1.5 md:flex">
            {nav.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => `rounded-xl px-4 py-2 text-[15px] font-medium transition ${isActive ? 'bg-accent/15 text-accent ring-1 ring-accent/50' : 'text-ink/85 hover:text-accent'}`}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto md:ml-0"><SearchBox /></div>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line px-4 py-2 md:hidden">
          {nav.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}
              className={({ isActive }) => `shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium ${isActive ? 'bg-accent/15 text-accent' : 'text-muted'}`}>{l.label}</NavLink>
          ))}
        </nav>
      </header>

      {/* hero */}
      <section className="mx-auto grid max-w-[1280px] items-center gap-16 px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2.5 rounded-full bg-accent/10 px-4 py-2 text-[13px] font-semibold text-accent ring-1 ring-accent/35">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Free streaming lounge
          </span>
          <h1 className="font-display mt-7 text-[44px] font-extrabold leading-[1.02] sm:text-[64px] lg:text-[72px]">
            A home for movies, series and anime,{' '}
            <span className="font-serif-i text-[1.08em] text-accent-strong">alone or together.</span>
          </h1>
          <p className="mt-7 max-w-[540px] text-[17px] leading-[1.7] text-ink/90">
            Browse movies, series and anime in one catalogue. Watch on your own, or open a room and chat with friends while you watch.
          </p>
          <p className="mt-3 max-w-[540px] text-[15.5px] leading-[1.7] text-muted">
            Resume where you stopped, save titles for later, and switch servers without leaving the page. No account, no sign-up.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/home" className={btn('primary', 'lg')}><Icon name="film" size={18} /> Explore</Link>
            <Link to="/rooms" className={btn('glass', 'lg')}><span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.9)]" /> Start watch party</Link>
          </div>

          <a href="#app" className="mt-8 inline-flex items-center gap-3 rounded-2xl bg-white/[0.04] py-2.5 pl-3 pr-5 ring-1 ring-white/10 transition hover:bg-white/[0.08]">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent"><Icon name="phone" size={20} /></span>
            <span className="text-left">
              <span className="block text-[14px] font-semibold">Get the Android app</span>
              <span className="block text-[12.5px] text-muted">{r ? [version, size].filter(Boolean).join('  /  ') || 'Ready to download' : 'Coming soon'}</span>
            </span>
            <Icon name="down" size={17} className="ml-2 text-muted" />
          </a>
        </div>

        <div className="relative">
          <PhoneMock cards={trending.data ?? []} />
          <div className="absolute -left-2 bottom-24 hidden rotate-[-4deg] items-center gap-3 rounded-2xl bg-surface/95 py-3 pl-3 pr-5 shadow-2xl shadow-black/70 ring-1 ring-white/10 backdrop-blur sm:flex lg:-left-10">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-ink"><Icon name="play" size={15} fill /></span>
            <span><span className="block text-[13px] font-semibold">Pick up where you left off</span><span className="block text-xs text-muted">Resumes at the exact minute</span></span>
          </div>
          <div className="absolute -right-2 top-20 hidden rotate-[3deg] items-center gap-3 rounded-2xl bg-surface/95 py-3 pl-3 pr-5 shadow-2xl shadow-black/70 ring-1 ring-white/10 backdrop-blur sm:flex lg:-right-8">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"><Icon name="users" size={18} /></span>
            <span><span className="block text-[13px] font-semibold">Watch rooms</span><span className="block text-xs text-muted">Chat while you watch</span></span>
          </div>
        </div>
      </section>

      {/* trending */}
      <section className="mx-auto max-w-[1280px] px-5 pb-6 sm:px-8">
        <Row title="Trending right now" cards={trending.data} loading={trending.isLoading} action={{ label: 'Browse everything', to: '/home' }} />
      </section>

      {/* features */}
      <section className="mx-auto mt-16 max-w-[1280px] border-t border-line px-5 py-16 sm:px-8">
        <h2 className="font-display text-[32px] font-extrabold leading-tight sm:text-[42px]">Made for movie night</h2>
        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="lift rounded-2xl border border-line bg-surface/70 p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/12 text-accent ring-1 ring-accent/25"><Icon name={f.icon} size={22} /></span>
              <h3 className="mt-5 text-[17px] font-bold leading-snug">{f.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* app / apk */}
      <section id="app" className="mx-auto max-w-[1280px] scroll-mt-24 px-5 pb-16 sm:px-8">
        <div className="relative overflow-hidden rounded-[2rem] border border-accent/25 bg-gradient-to-br from-[#1a160c] via-surface to-surface p-7 sm:p-12">
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-accent/15 blur-3xl" />
          <div className="relative grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3.5 py-1.5 text-[13px] font-semibold text-accent ring-1 ring-accent/30"><Icon name="phone" size={14} /> Android app</span>
              <h2 className="font-display mt-5 text-[34px] font-extrabold leading-[1.04] sm:text-[48px]">Take LauraTV with you.</h2>
              <p className="mt-4 max-w-[480px] text-[16px] leading-relaxed text-muted">A full-screen player, quick resume and a layout built for one hand. Download the APK and install it in a minute.</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                {downloadBtn()}
                {!isAndroid() ? <span className="text-[13px] text-faint">Open this page on your Android phone to install.</span> : null}
              </div>
              <dl className="mt-9 grid max-w-md grid-cols-3 gap-6 text-sm">
                <div><dt className="text-faint">Version</dt><dd className="mt-1 font-semibold">{version || (r ? 'Latest' : 'Soon')}</dd></div>
                <div><dt className="text-faint">Size</dt><dd className="mt-1 font-semibold">{size ?? '–'}</dd></div>
                <div><dt className="text-faint">Updated</dt><dd className="mt-1 font-semibold">{updated ?? '–'}</dd></div>
              </dl>
              {r?.notes ? <p className="mt-7 max-w-md whitespace-pre-line border-l-2 border-accent/40 pl-4 text-[14px] leading-relaxed text-muted">{r.notes}</p> : null}
            </div>
            <ol className="space-y-4">
              {[
                ['Download the file', 'Tap the button on your Android phone. Your browser saves a file ending in .apk.'],
                ['Allow the install', 'Open the file. If Android asks, allow installs from your browser, just this once.'],
                ['Open LauraTV', 'Find it on your home screen and press play.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4 rounded-2xl bg-bg/50 p-5 ring-1 ring-white/[0.07]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-ink">{i + 1}</span>
                  <div><p className="font-semibold">{t}</p><p className="mt-1 text-[14.5px] leading-relaxed text-muted">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* TV app */}
      <section id="tv" className="mx-auto max-w-[1280px] scroll-mt-24 px-5 pb-16 sm:px-8">
        <div className="relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-[#0f1420] via-surface to-surface p-7 sm:p-12">
          <div className="pointer-events-none absolute -left-20 -top-24 h-80 w-80 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3.5 py-1.5 text-[13px] font-semibold text-accent ring-1 ring-accent/30"><Icon name="tv" size={14} /> Fire TV &amp; Android TV</span>
              <h2 className="font-display mt-5 text-[34px] font-extrabold leading-[1.04] sm:text-[48px]">LauraTV on the big screen.</h2>
              <p className="mt-4 max-w-[480px] text-[16px] leading-relaxed text-muted">Built for the remote: browse with the D-pad, resume where you stopped and play on your TV. A separate, light app, not the phone one.</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                {tv ? (
                  <a href={tv.url} download className={btn('primary', 'lg')}><Icon name="download" size={18} /> Download for TV{tvVersion ? ` ${tvVersion}` : ''}</a>
                ) : (
                  <span className={`${btn('glass', 'lg')} cursor-default opacity-60`}><Icon name="download" size={18} /> {tvRelease.isLoading ? 'Checking for the TV app…' : 'TV app coming soon'}</span>
                )}
              </div>
              <dl className="mt-9 grid max-w-md grid-cols-3 gap-6 text-sm">
                <div><dt className="text-faint">Version</dt><dd className="mt-1 font-semibold">{tvVersion || (tv ? 'Latest' : 'Soon')}</dd></div>
                <div><dt className="text-faint">Size</dt><dd className="mt-1 font-semibold">{formatBytes(tv?.sizeBytes) ?? '–'}</dd></div>
                <div><dt className="text-faint">Updated</dt><dd className="mt-1 font-semibold">{tv?.date ? new Date(tv.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '–'}</dd></div>
              </dl>
              {tv?.notes ? <p className="mt-7 max-w-md whitespace-pre-line border-l-2 border-accent/40 pl-4 text-[14px] leading-relaxed text-muted">{tv.notes}</p> : null}
            </div>
            <ol className="space-y-4">
              {[
                ['Get the Downloader app', 'On Fire TV, install “Downloader” from the Appstore. On Android TV, use any file manager or Downloader from Play Store.'],
                ['Enter this page address', 'Open Downloader, type this site’s address and press Go, or copy the download link from this page. Download the TV file.'],
                ['Install and open', 'Allow installs from Downloader when asked, press Install, then open LauraTV from your apps.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4 rounded-2xl bg-bg/50 p-5 ring-1 ring-white/[0.07]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-ink">{i + 1}</span>
                  <div><p className="font-semibold">{t}</p><p className="mt-1 text-[14.5px] leading-relaxed text-muted">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Web app: add to home screen */}
      <section id="install" className="mx-auto max-w-[1280px] scroll-mt-24 px-5 pb-16 sm:px-8">
        <div className="rounded-[2rem] border border-line bg-surface p-7 sm:p-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3.5 py-1.5 text-[13px] font-semibold text-accent ring-1 ring-accent/30"><Icon name="phone" size={14} /> iPhone, iPad &amp; any phone</span>
          <h2 className="font-display mt-5 text-[34px] font-extrabold leading-[1.04] sm:text-[48px]">No download. Just add it.</h2>
          <p className="mt-4 max-w-[560px] text-[16px] leading-relaxed text-muted">LauraTV also works as a web app. Add it to your Home Screen and it opens full screen with its own icon, and it updates by itself.</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            {inst.state === 'installed' ? (
              <span className={`${btn('glass', 'lg')} cursor-default`}><Icon name="check" size={18} /> You are using the app</span>
            ) : inst.canPrompt ? (
              <button onClick={() => void inst.install()} className={btn('primary', 'lg')}><Icon name="download" size={18} /> Install LauraTV</button>
            ) : null}
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl bg-bg/50 p-5 ring-1 ring-white/[0.07]">
              <p className="mb-4 font-semibold">iPhone &amp; iPad</p>
              <InstallSteps platform="ios" />
            </div>
            <div className="rounded-2xl bg-bg/50 p-5 ring-1 ring-white/[0.07]">
              <p className="mb-4 font-semibold">Android</p>
              <InstallSteps platform="android" />
            </div>
          </div>
          <p className="mt-6 max-w-[640px] text-[13.5px] leading-relaxed text-faint">On iPhone the video may pause when you lock the screen or switch apps. That is an iOS rule for web apps. Picture-in-Picture is available when the player allows it.</p>
        </div>
      </section>

      {/* built by */}
      <section className="mx-auto max-w-[1280px] px-5 pb-20 sm:px-8">
        <div className="flex flex-col gap-6 rounded-3xl border border-line bg-surface/60 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-5">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 text-lg font-bold text-accent ring-1 ring-accent/30">{OWNER.initials}</span>
            <div>
              <p className="text-sm text-faint">Built and run by</p>
              <p className="text-[19px] font-bold leading-tight">{OWNER.name}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`mailto:${OWNER.email}`} className={btn('glass', 'sm')}><Icon name="mail" size={15} /> {OWNER.email}</a>
            <a href={`https://instagram.com/${OWNER.instagram}`} target="_blank" rel="noreferrer" className={btn('glass', 'sm')}><Icon name="at" size={15} /> {OWNER.instagram}</a>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div><Logo size={26} /><p className="mt-2 text-[13px] text-faint">Movies, series and anime.</p></div>
          <nav className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-muted">
            {nav.map((l) => <Link key={l.to} to={l.to} className="transition hover:text-accent">{l.label}</Link>)}
            <Link to="/legal/copyright" className="transition hover:text-accent">Copyright</Link>
            <Link to="/legal/terms" className="transition hover:text-accent">Terms</Link>
            <Link to="/legal/privacy" className="transition hover:text-accent">Privacy</Link>
          </nav>
        </div>
        <p className="mx-auto max-w-[1280px] px-5 text-[12.5px] leading-relaxed text-faint sm:px-8">
          LauraTV does not host or upload any video. Titles and artwork come from TMDB and MyAnimeList; playback is provided by third-party servers. This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
        <p className="mx-auto max-w-[1280px] px-5 pb-8 pt-3 text-[12.5px] text-faint sm:px-8">© 2026 {OWNER.name}. All rights reserved.</p>
      </footer>
    </div>
  )
}
