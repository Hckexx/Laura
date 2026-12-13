import { useSyncExternalStore } from 'react'

export interface Toast { id: number; kind: 'info' | 'success' | 'error'; title: string; text?: string }

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

/** Small confirmation message that disappears by itself. */
export function toast(title: string, opts: { kind?: Toast['kind']; text?: string; ms?: number } = {}) {
  const t: Toast = { id: nextId++, kind: opts.kind ?? 'success', title, text: opts.text }
  toasts = [...toasts.slice(-2), t]
  emit()
  setTimeout(() => dismissToast(t.id), opts.ms ?? 2600)
}

export function useToasts() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => toasts, () => toasts)
}
