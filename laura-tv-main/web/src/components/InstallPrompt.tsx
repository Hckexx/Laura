import { useState, type ReactNode } from 'react'
import Icon from './Icon'
import { btn } from './States'
import { dismissInstall, installDismissed, useInstall } from '../lib/install'

/** The iOS "Share" glyph (a box with an arrow pointing up). */
export function ShareGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="inline-block align-[-3px]">
      <path d="M12 15V3.5M8 7l4-4 4 4M6.5 10.5H6A1.5 1.5 0 0 0 4.5 12v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-.5" />
    </svg>
  )
}

/** Steps for the current device. Used in the banner and on the About page. */
export function InstallSteps({ platform }: { platform: 'ios' | 'android' }) {
  const steps: ReactNode[] = platform === 'ios'
    ? [
        <>Open LauraTV in <b>Safari</b> (the page you are on now).</>,
        <>Tap the <b>Share</b> button <ShareGlyph /> at the bottom of the screen.</>,
        <>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</>,
      ]
    : [
        <>Open the browser menu <b>⋮</b> in the top corner.</>,
        <>Tap <b>Install app</b> (or <b>Add to Home screen</b>).</>,
        <>Confirm. LauraTV appears with the other apps on your phone.</>,
      ]
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-muted">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-accent-ink">{i + 1}</span>
          <span>{s}</span>
        </li>
      ))}
    </ol>
  )
}
/** A dismissible card shown on phones that have not installed LauraTV yet. */
export default function InstallPrompt() {
  const { state, canPrompt, install } = useInstall()
  const [hidden, setHidden] = useState(() => installDismissed())
  if (hidden || (state !== 'ios' && state !== 'android')) return null
  const close = () => { dismissInstall(); setHidden(true) }

  return (
    <div className="mx-auto mt-4 max-w-[1280px] px-5 sm:px-8">
      <div className="relative rounded-2xl border border-line bg-surface p-4 pr-12 sm:p-5 sm:pr-14">
        <button onClick={close} aria-label="Dismiss" className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-white/5 hover:text-ink">
          <Icon name="x" size={16} />
        </button>
        <p className="font-semibold">Add LauraTV to your Home Screen</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-muted">Opens full screen like an app, with its own icon. No download needed.</p>
        {canPrompt ? (
          <div className="mt-3 flex items-center gap-3">
            <button onClick={() => void install()} className={btn('primary', 'sm')}><Icon name="download" size={16} /> Install</button>
            <button onClick={close} className="text-sm text-muted hover:text-ink">Not now</button>
          </div>
        ) : (
          <details className="mt-3 group">
            <summary className="cursor-pointer list-none text-sm font-medium text-accent">Show me how</summary>
            <div className="mt-3"><InstallSteps platform={state === 'ios' ? 'ios' : 'android'} /></div>
          </details>
        )}
      </div>
    </div>
  )
}
