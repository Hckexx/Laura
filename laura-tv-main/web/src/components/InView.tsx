import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Mounts its children only when they are about to scroll into view, so a long page does not fire every request at once. */
export default function InView({ children, minHeight = 260 }: { children: ReactNode; minHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (seen) return
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { setSeen(true); return }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect() }
    }, { rootMargin: '500px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  return <div ref={ref} style={seen ? undefined : { minHeight }}>{seen ? children : null}</div>
}
