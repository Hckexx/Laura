import type { ReactNode } from 'react'
import Icon, { type IconName } from './Icon'

export function Empty({ icon = 'film', title, text, children }: { icon?: IconName; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-4 py-20 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted"><Icon name={icon} /></div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {text ? <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p> : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  )
}

export function ErrorState({ onRetry, title = 'Could not load this', text = 'The server may be waking up or you may be offline.' }: { onRetry?: () => void; title?: string; text?: string }) {
  return (
    <Empty icon="alert" title={title} text={text}>
      {onRetry ? <Button onClick={onRetry} variant="soft"><Icon name="refresh" size={16} /> Try again</Button> : null}
    </Empty>
  )
}

export type BtnVariant = 'primary' | 'glass' | 'outline' | 'ghost' | 'on'
/** Class string for anything that should look like a button (Link, a, button). */
export const btn = (variant: BtnVariant = 'primary', size: 'md' | 'sm' | 'lg' = 'md', icon = false) =>
  `btn btn-${variant}${size === 'sm' ? ' btn-sm' : size === 'lg' ? ' btn-lg' : ''}${icon ? ' btn-icon' : ''}`

type BtnProps = { variant?: BtnVariant | 'solid' | 'soft'; size?: 'md' | 'sm' | 'lg'; icon?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>
export function Button({ variant = 'primary', size = 'md', icon = false, className = '', ...rest }: BtnProps) {
  const v: BtnVariant = variant === 'solid' ? 'primary' : variant === 'soft' ? 'glass' : variant
  return <button {...rest} className={`${btn(v, size, icon)} ${className}`} />
}

export function Spinner({ size = 22 }: { size?: number }) {
  return <span style={{ width: size, height: size }} className="inline-block animate-spin rounded-full border-2 border-white/15 border-t-accent" />
}

export function PageLoader() {
  return <div className="flex h-[60vh] items-center justify-center"><Spinner size={28} /></div>
}
