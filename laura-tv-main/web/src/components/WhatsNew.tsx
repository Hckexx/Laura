import { useEffect, useState } from 'react'
import Icon from './Icon'
import { APP_VERSION } from '../lib/config'

const KEY = 'lauratv.whatsnew'
const NOTES: Record<string, { title: string; points: string[] }> = {
  '2.0.0': {
    title: 'LauraTV 2.0',
    points: [
      'New and upcoming: films in cinemas, coming soon, series airing today and new anime.',
      'A full Top 10 page for movies, series, anime and all-time best.',
      'Weekly anime schedule, day by day.',
      'Tonight’s pick on Home, plus quick links to Top 10, new releases and Surprise me.',
    ],
  },
  '1.14.1': {
    title: 'What’s new on LauraTV',
    points: ['A new download page for app updates.'],
  },
  '1.14.0': {
    title: 'What’s new on LauraTV',
    points: ['Small behind-the-scenes update: an anonymous total of watch time (just seconds, nothing about what you watch) helps keep LauraTV running well.'],
  },
  '1.13.0': {
    title: 'What’s new on LauraTV',
    points: [
      'Share your My List or Watch later as a list of titles with links.',
    ],
  },
  '1.12.1': {
    title: 'What’s new on LauraTV',
    points: [
      'New look by default: Midnight background with an Ice accent. You can change it any time in Profile.',
    ],
  },
  '1.12.0': {
    title: 'What’s new on LauraTV',
    points: [
      'Search has filters: year, rating and sort (best match, top rated, newest).',
      'Share the exact episode you are watching with the new share button in the player.',
      'If you lose your connection, you now see a friendly offline page.',
    ],
  },
  '1.11.0': {
    title: 'What’s new on LauraTV',
    points: [
      'Movie, series and anime pages play a quiet trailer behind the header. Mute it with the button, or turn it off in Profile.',
      'Home has a “Because you watched” row based on what you watched last.',
      'Hover a poster for a short summary. In the player, press F for fullscreen, N next, P previous, S next server.',
      'Search finds titles even with a typo, like “akasamlo” for “Aakasamlo”.',
      'Servers: Selene first, then Helios.',
      'A calmer “slow connection” notice instead of server messages.',
    ],
  },
}

/** Shown once to returning visitors after an update. New visitors never see it. */
export default function WhatsNew() {
  const [open, setOpen] = useState(false)
  const notes = NOTES[APP_VERSION]
  useEffect(() => {
    try {
      const seen = localStorage.getItem(KEY)
      if (seen === APP_VERSION) return
      localStorage.setItem(KEY, APP_VERSION)
      if (seen && notes) setOpen(true)
    } catch { /* no sheet */ }
  }, [notes])
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [open])
  if (!open || !notes) return null
  return (
    <div className="fade fixed inset-0 z-[65] flex items-center justify-center bg-black/75 p-4" onClick={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label={notes.title} onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-[#14171c] p-6 ring-1 ring-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
        <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-accent"><Icon name="spark" size={16} /> Updated · v{APP_VERSION}</p>
        <h2 className="mt-2 font-display text-2xl font-bold">{notes.title}</h2>
        <ul className="mt-4 space-y-3">
          {notes.points.map((p) => (
            <li key={p} className="flex gap-3 text-[15px] leading-relaxed text-ink/80"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{p}</li>
          ))}
        </ul>
        <button onClick={() => setOpen(false)} className="btn btn-primary mt-6 w-full">Got it</button>
      </div>
    </div>
  )
}
