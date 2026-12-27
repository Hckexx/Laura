import { useState } from 'react'
import Icon from '../components/Icon'
import { Avatar } from '../components/Layout'
import { Button } from '../components/States'
import { avatars, clearHistory, myList, useHistory, saveProfile, useProfile, watchLater } from '../lib/library'
import { APP_VERSION } from '../lib/config'
import { useTitle } from '../lib/hooks'
import { toast } from '../lib/toast'
import SyncCard from '../components/SyncCard'
import { accentThemes, backgroundThemes, DEFAULT_THEME, saveTheme, useThemeSettings } from '../lib/theme'

export default function Profile() {
  useTitle('Your profile')
  const profile = useProfile()
  const theme = useThemeSettings()
  const history = useHistory()
  const list = myList.use()
  const later = watchLater.use()
  const [name, setName] = useState(profile.name === 'Guest' ? '' : profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [saved, setSaved] = useState(false)
  const displayName = name.trim() || 'Guest'
  const isDefaultTheme = theme.accent === DEFAULT_THEME.accent && theme.background === DEFAULT_THEME.background

  const save = () => {
    saveProfile({ name, avatar })
    toast('Profile saved')
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }

  const stats = [
    { label: 'Watched', value: history.length, icon: 'film' as const, note: 'Your viewing trail' },
    { label: 'My List', value: list.length, icon: 'bookmark' as const, note: 'Saved favourites' },
    { label: 'Watch later', value: later.length, icon: 'clock' as const, note: 'Queued for later' },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.24em] text-accent">
            <span className="h-px w-6 bg-accent" /> YOUR CORNER OF LAURATV
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Your profile<span className="text-accent">.</span></h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            Make it yours. Your name and avatar show up when you watch together.
          </p>
        </div>
        <div className="hidden rounded-2xl border border-line bg-surface/70 px-4 py-3 text-right sm:block">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-faint">Current profile</p>
          <p className="mt-1 text-sm font-semibold">{profile.name}</p>
          <p className="mt-0.5 text-xs text-muted">Saved on this device</p>
        </div>
      </div>

      <section className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-[#17191d] shadow-2xl shadow-black/25">
        <div className="pointer-events-none absolute inset-0 -z-10" style={{ background: 'radial-gradient(ellipse at 12% 0%, rgb(var(--theme-accent-rgb) / .22), transparent 45%), radial-gradient(ellipse at 100% 100%, rgb(var(--theme-accent-rgb) / .08), transparent 45%)' }} />
        <div className="grid gap-6 p-5 sm:grid-cols-[minmax(0,1fr)_240px] sm:items-center sm:p-8 lg:p-10">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <div className="relative shrink-0">
              <div className="rounded-full p-1 ring-1 ring-accent/50 shadow-[0_0_42px_-15px_rgba(229,184,105,.8)]">
                <Avatar id={avatar} name={displayName} size={76} />
              </div>
              <span className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-[#17191d] bg-accent text-accent-ink">
                <Icon name="check" size={12} />
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/50">WELCOME BACK</p>
              <h2 className="mt-1 truncate font-display text-2xl font-bold sm:text-3xl">{displayName}</h2>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[.04] px-2.5 py-1 text-[11px] text-white/65">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Local profile
              </p>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4 sm:text-right">
            <p className="text-xs text-white/50">Your library at a glance</p>
            <p className="mt-1 font-display text-3xl font-bold">{history.length + list.length + later.length}</p>
            <p className="mt-1 text-xs text-white/50">items across your activity</p>
          </div>
        </div>
      </section>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="group rounded-2xl border border-line bg-surface/80 p-4 transition hover:border-accent/30 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon name={s.icon} size={19} /></span>
              <span className="font-display text-3xl font-bold tabular-nums">{s.value}</span>
            </div>
            <p className="mt-4 text-sm font-semibold">{s.label}</p>
            <p className="mt-1 text-xs text-muted">{s.note}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-3xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon name="palette" size={20} /></span>
            <div>
              <h2 className="text-lg font-semibold">Your LauraTV look</h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">Tune the accent and the canvas. Your choice updates the whole site and stays saved on this device.</p>
            </div>
          </div>
          <Button variant="glass" size="sm" onClick={() => { saveTheme(DEFAULT_THEME); toast('Default Midnight and Ice theme restored') }} disabled={isDefaultTheme} className="shrink-0">
            <Icon name="refresh" size={15} /> Default
          </Button>
        </div>

        <div className="mt-7 grid gap-7 md:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">Accent colour</h3><span className="text-xs text-muted">{accentThemes.find((x) => x.id === theme.accent)?.label ?? 'Amber'}</span></div>
            <div className="mt-3 flex flex-wrap gap-3">
              {accentThemes.map((choice) => <button key={choice.id} type="button" aria-label={`${choice.label} accent`} aria-pressed={theme.accent === choice.id} onClick={() => saveTheme({ ...theme, accent: choice.id })} className={`group flex items-center gap-2 rounded-full border px-3 py-2 text-xs transition ${theme.accent === choice.id ? 'border-accent bg-accent/10 text-ink' : 'border-line text-muted hover:border-white/20 hover:text-ink'}`}>
                <span className={`h-4 w-4 rounded-full ${theme.accent === choice.id ? 'ring-2 ring-white/80 ring-offset-2 ring-offset-surface' : ''}`} style={{ background: choice.value }} />{choice.label}
              </button>)}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">Background</h3><span className="text-xs text-muted">{backgroundThemes.find((x) => x.id === theme.background)?.label ?? 'Obsidian'}</span></div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {backgroundThemes.map((choice) => <button key={choice.id} type="button" aria-label={`${choice.label} background`} aria-pressed={theme.background === choice.id} onClick={() => saveTheme({ ...theme, background: choice.id })} className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs transition ${theme.background === choice.id ? 'border-accent bg-accent/10 text-ink' : 'border-line text-muted hover:border-white/20 hover:text-ink'}`}>
                <span className="h-7 w-7 shrink-0 rounded-lg border border-white/15" style={{ background: choice.value }} /><span>{choice.label}</span>{theme.background === choice.id ? <Icon name="check" size={14} className="ml-auto text-accent" /> : null}
              </button>)}
            </div>
          </div>
        </div>
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line p-3 sm:p-4" style={{ background: backgroundThemes.find((x) => x.id === theme.background)?.value ?? '#0d0f12' }}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: accentThemes.find((x) => x.id === theme.accent)?.value ?? '#e5b869', color: '#111318' }}><Icon name="play" size={16} /></span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold">A little preview</p><p className="mt-0.5 text-xs text-white/55">Your next watch starts here.</p></div>
          <span className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ background: accentThemes.find((x) => x.id === theme.accent)?.value ?? '#e5b869', color: '#111318' }}>Play now</span>
        </div>
      </section>

      <SyncCard />

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-3xl border border-line bg-surface p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon name="user" size={20} /></span>
            <div>
              <h2 className="text-lg font-semibold">Make it yours</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">Pick a display name and a colour that feels like you.</p>
            </div>
          </div>

          <label htmlFor="profile-name" className="mb-2 mt-7 block text-xs font-semibold uppercase tracking-wider text-muted">Display name</label>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-black/20 px-3 focus-within:border-accent/50 focus-within:ring-2 focus-within:ring-accent/10">
            <Icon name="at" size={18} className="shrink-0 text-muted" />
            <input id="profile-name" value={name} maxLength={24} onChange={(e) => { setName(e.target.value); setSaved(false) }}
              onKeyDown={(e) => { if (e.key === 'Enter') save() }}
              placeholder="What should we call you?" className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-faint" />
            <span className="text-[10px] tabular-nums text-faint">{name.length}/24</span>
          </div>

          <div className="mb-3 mt-7 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Choose your colour</h3>
              <p className="mt-1 text-xs text-muted">Your avatar appears in watch rooms.</p>
            </div>
            <span className="text-xs text-faint">{avatars.findIndex((a) => a.id === avatar) + 1} of {avatars.length}</span>
          </div>
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
            {avatars.map((a) => (
              <button key={a.id} onClick={() => { setAvatar(a.id); setSaved(false) }} aria-label={`${a.id} avatar colour`} aria-pressed={avatar === a.id}
                className={`group flex flex-col items-center gap-2 rounded-2xl border p-2 transition ${avatar === a.id ? 'border-accent bg-accent/[.08]' : 'border-transparent hover:border-white/10 hover:bg-white/[.03]'}`}>
                <span className={`rounded-full p-0.5 transition ${avatar === a.id ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : 'group-hover:scale-105'}`}>
                  <Avatar id={a.id} name={displayName} size={38} />
                </span>
                <span className={`text-[10px] capitalize ${avatar === a.id ? 'font-semibold text-accent' : 'text-muted'}`}>{a.id}</span>
              </button>
            ))}
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-faint">No account needed. This profile is stored in this browser.</p>
            <Button onClick={save} className="min-w-36">
              <Icon name={saved ? 'check' : 'check'} size={16} /> {saved ? 'Changes saved' : 'Save profile'}
            </Button>
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[.05] text-muted"><Icon name="info" size={20} /></span>
              <div>
                <h2 className="font-semibold">Your privacy</h2>
                <p className="mt-0.5 text-xs text-muted">Simple by design</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3 text-sm text-white/75">
              <li className="flex gap-2.5"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-accent" /> Profile stays in this browser</li>
              <li className="flex gap-2.5"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-accent" /> No password or account required</li>
              <li className="flex gap-2.5"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-accent" /> Clear individual lists below</li>
            </ul>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger/10 text-danger"><Icon name="trash" size={19} /></span>
              <div>
                <h2 className="font-semibold">Reset your library</h2>
                <p className="mt-0.5 text-xs text-muted">These actions cannot be undone.</p>
              </div>
            </div>
            <div className="mt-5 space-y-2">
              <Button variant="glass" size="sm" className="w-full justify-start" onClick={() => { if (window.confirm('Clear your entire watch history?')) { clearHistory(); toast('Watch history cleared') } }}>
                <Icon name="clock" size={15} /> Clear watch history
              </Button>
              <Button variant="glass" size="sm" className="w-full justify-start" onClick={() => { if (window.confirm('Remove everything from My List?')) { myList.clear(); toast('My List cleared') } }}>
                <Icon name="bookmark" size={15} /> Clear My List
              </Button>
              <Button variant="glass" size="sm" className="w-full justify-start" onClick={() => { if (window.confirm('Clear your Watch later queue?')) { watchLater.clear(); toast('Watch later cleared') } }}>
                <Icon name="trash" size={15} /> Clear Watch later
              </Button>
            </div>
          </section>

          <div className="flex items-center justify-between px-1 text-xs text-faint">
            <span>LauraTV Web</span>
            <span>v{APP_VERSION}</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
