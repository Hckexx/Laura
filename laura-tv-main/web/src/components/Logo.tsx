export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="var(--color-accent)" />
      <path d="M25 19v26l22-13z" fill="var(--color-accent-ink)" />
    </svg>
  )
}

export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="text-[19px] font-semibold tracking-tight text-ink">
        Laura<span className="text-accent">TV</span>
      </span>
    </span>
  )
}
