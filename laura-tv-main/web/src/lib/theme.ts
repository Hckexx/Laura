import { useEffect, useState } from 'react'

export interface ThemeChoice { id: string; label: string; value: string }
export const accentThemes: ThemeChoice[] = [
  { id: 'amber', label: 'Amber', value: '#e5b869' },
  { id: 'violet', label: 'Violet', value: '#b6a0ff' },
  { id: 'ocean', label: 'Ocean', value: '#72b7f2' },
  { id: 'rose', label: 'Rose', value: '#f08eaa' },
  { id: 'mint', label: 'Mint', value: '#83d4b0' },
  { id: 'ice', label: 'Ice', value: '#8ddde0' },
]
export const backgroundThemes: ThemeChoice[] = [
  { id: 'black', label: 'Obsidian', value: '#0d0f12' },
  { id: 'midnight', label: 'Midnight', value: '#101526' },
  { id: 'slate', label: 'Slate', value: '#15191f' },
  { id: 'plum', label: 'Plum', value: '#19131d' },
  { id: 'forest', label: 'Forest', value: '#101a17' },
]
export interface ThemeSettings { accent: string; background: string }
export const DEFAULT_THEME: ThemeSettings = { accent: 'ice', background: 'midnight' }
const KEY = 'lauratv.theme.v1'
function readTheme(): ThemeSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null') as Partial<ThemeSettings> | null
    return {
      accent: accentThemes.some((x) => x.id === raw?.accent) ? raw!.accent! : DEFAULT_THEME.accent,
      background: backgroundThemes.some((x) => x.id === raw?.background) ? raw!.background! : DEFAULT_THEME.background,
    }
  } catch { return DEFAULT_THEME }
}
export function saveTheme(value: ThemeSettings) {
  const safe = {
    accent: accentThemes.some((x) => x.id === value.accent) ? value.accent : DEFAULT_THEME.accent,
    background: backgroundThemes.some((x) => x.id === value.background) ? value.background : DEFAULT_THEME.background,
  }
  try { localStorage.setItem(KEY, JSON.stringify(safe)) } catch { /* private browsing */ }
  window.dispatchEvent(new CustomEvent('lauratv:theme-change'))
}
export function useThemeSettings() {
  const [theme, setTheme] = useState<ThemeSettings>(readTheme)
  useEffect(() => {
    const update = () => setTheme(readTheme())
    window.addEventListener('lauratv:theme-change', update)
    window.addEventListener('storage', update)
    return () => { window.removeEventListener('lauratv:theme-change', update); window.removeEventListener('storage', update) }
  }, [])
  return theme
}
export function applyTheme(theme: ThemeSettings) {
  const accent = accentThemes.find((x) => x.id === theme.accent)?.value ?? accentThemes[0].value
  const bg = backgroundThemes.find((x) => x.id === theme.background)?.value ?? backgroundThemes[0].value
  const root = document.documentElement
  const rgb = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16)
    return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
  }
  const luminance = (hex: string) => {
    const [r, g, b] = rgb(hex).split(' ').map((v) => Number(v) / 255)
    const linear = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
    return .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b)
  }
  const aRgb = rgb(accent)
  const bgRgb = rgb(bg)
  root.style.setProperty('--color-accent', accent)
  root.style.setProperty('--color-accent-strong', `color-mix(in srgb, ${accent} 86%, white 14%)`)
  root.style.setProperty('--color-accent-ink', luminance(accent) > .48 ? '#111318' : '#ffffff')
  root.style.setProperty('--color-bg', bg)
  root.style.setProperty('--color-surface', `color-mix(in srgb, ${bg} 96%, white 4%)`)
  root.style.setProperty('--color-surface-2', `color-mix(in srgb, ${bg} 90%, white 10%)`)
  root.style.setProperty('--theme-accent-rgb', aRgb)
  root.style.setProperty('--theme-bg-rgb', bgRgb)
  root.style.colorScheme = 'dark'
}
