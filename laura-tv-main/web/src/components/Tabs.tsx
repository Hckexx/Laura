export default function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="no-scrollbar sticky top-16 z-20 -mx-4 flex gap-1 overflow-x-auto border-b border-line bg-bg/85 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={`relative shrink-0 px-4 py-4 text-[15px] font-medium transition ${value === t.id ? 'text-ink' : 'text-muted hover:text-ink'}`}>
          {t.label}{t.count !== undefined ? <span className="ml-2 text-xs text-faint">{t.count}</span> : null}
          <span className={`absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-accent transition-opacity ${value === t.id ? 'opacity-100' : 'opacity-0'}`} />
        </button>
      ))}
    </div>
  )
}

export function Facts({ items }: { items: [string, React.ReactNode | undefined | null | false][] }) {
  const rows = items.filter(([, v]) => v !== undefined && v !== null && v !== false && v !== '')
  if (!rows.length) return null
  return (
    <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[13px] text-faint">{k}</dt>
          <dd className="mt-1.5 text-[15px] leading-snug text-ink/90">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
