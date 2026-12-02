export type ThemePref = 'light' | 'dark' | 'system'

export const PALETTES = [
  { id: 'original', name: 'Original' },
  { id: 'matcha', name: 'Matcha' },
  { id: 'sand', name: 'Sand' },
  { id: 'nordic', name: 'Nordic' },
  { id: 'terracotta', name: 'Terracotta' },
  { id: 'lavender', name: 'Lavender' },
  { id: 'graphite', name: 'Graphite' },
  { id: 'olive', name: 'Olive' },
] as const
export type PaletteId = (typeof PALETTES)[number]['id']
export const DEFAULT_PALETTE: PaletteId = 'original'

export function isPaletteId(value: unknown): value is PaletteId {
  return PALETTES.some((p) => p.id === value)
}

/** Copias locales para aplicar modo y paleta antes del primer pintado (ver index.html). */
export const THEME_STORAGE_KEY = 'folio-theme'
export const PALETTE_STORAGE_KEY = 'folio-palette'

const media = () => window.matchMedia('(prefers-color-scheme: dark)')

function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* almacenamiento no disponible: no es crítico */
  }
}

export function resolveTheme(pref: ThemePref): 'light' | 'dark' {
  return pref === 'system' ? (media().matches ? 'dark' : 'light') : pref
}

export function applyTheme(pref: ThemePref) {
  document.documentElement.dataset.theme = resolveTheme(pref)
  remember(THEME_STORAGE_KEY, pref)
}

export function applyPalette(palette: PaletteId) {
  document.documentElement.dataset.palette = palette
  remember(PALETTE_STORAGE_KEY, palette)
}

/** Sigue los cambios del sistema mientras la preferencia sea "system". */
export function watchSystemTheme(pref: ThemePref): () => void {
  if (pref !== 'system') return () => {}
  const mq = media()
  const onChange = () => applyTheme('system')
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}
