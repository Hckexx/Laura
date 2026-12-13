import { useEffect, useState } from 'react'

export function useTitle(title?: string) {
  useEffect(() => {
    const prev = document.title
    document.title = title ? `${title} · LauraTV` : 'LauraTV'
    return () => { document.title = prev }
  }, [title])
}

export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}
