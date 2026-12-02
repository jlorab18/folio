export type ThemePref = 'light' | 'dark' | 'system'

/** Copia local del tema para aplicarlo antes del primer pintado (ver index.html). */
export const THEME_STORAGE_KEY = 'folio-theme'

const media = () => window.matchMedia('(prefers-color-scheme: dark)')

export function resolveTheme(pref: ThemePref): 'light' | 'dark' {
  return pref === 'system' ? (media().matches ? 'dark' : 'light') : pref
}

export function applyTheme(pref: ThemePref) {
  document.documentElement.dataset.theme = resolveTheme(pref)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref)
  } catch {
    /* almacenamiento no disponible: no es crítico */
  }
}

/** Sigue los cambios del sistema mientras la preferencia sea "system". */
export function watchSystemTheme(pref: ThemePref): () => void {
  if (pref !== 'system') return () => {}
  const mq = media()
  const onChange = () => applyTheme('system')
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}
