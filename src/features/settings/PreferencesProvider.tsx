import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/AuthProvider'
import { configureMoney, CURRENCIES, DEFAULT_CURRENCY, type CurrencyCode } from '@/lib/money'
import { supabase } from '@/lib/supabase'
import {
  applyPalette,
  applyTheme,
  DEFAULT_PALETTE,
  isPaletteId,
  watchSystemTheme,
  type PaletteId,
  type ThemePref,
} from './theme'

/** Preferencias de personalización. Se guardan en user_metadata.preferences. */
export interface Preferences {
  theme: ThemePref
  /** Colección cromática, independiente del modo claro/oscuro */
  palette: PaletteId
  currency: CurrencyCode
  hideAmounts: boolean
}

const DEFAULTS: Preferences = {
  theme: 'light',
  palette: DEFAULT_PALETTE,
  currency: DEFAULT_CURRENCY,
  hideAmounts: false,
}

interface PreferencesState {
  prefs: Preferences
  /** Aplica al instante y guarda en la cuenta. Devuelve el error, si lo hay. */
  update: (patch: Partial<Preferences>) => Promise<string | null>
}

const Ctx = createContext<PreferencesState | null>(null)

function sanitize(raw: unknown): Preferences {
  const p = (raw ?? {}) as Partial<Preferences>
  return {
    theme: p.theme === 'dark' || p.theme === 'system' || p.theme === 'light' ? p.theme : DEFAULTS.theme,
    // Usuarios sin paleta guardada → Original
    palette: isPaletteId(p.palette) ? p.palette : DEFAULTS.palette,
    currency: CURRENCIES.some((c) => c.code === p.currency) ? (p.currency as CurrencyCode) : DEFAULTS.currency,
    hideAmounts: typeof p.hideAmounts === 'boolean' ? p.hideAmounts : DEFAULTS.hideAmounts,
  }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const [prefs, setPrefs] = useState<Preferences>(() => sanitize(session?.user.user_metadata?.preferences))

  // El formato de dinero se configura antes de pintar a los hijos
  configureMoney({ currency: prefs.currency, hidden: prefs.hideAmounts })

  useEffect(() => {
    applyTheme(prefs.theme)
    return watchSystemTheme(prefs.theme)
  }, [prefs.theme])

  useEffect(() => {
    applyPalette(prefs.palette)
  }, [prefs.palette])

  const update = useCallback(
    async (patch: Partial<Preferences>) => {
      const next = { ...prefs, ...patch }
      setPrefs(next)
      const { error } = await supabase.auth.updateUser({ data: { preferences: next } })
      return error?.message ?? null
    },
    [prefs],
  )

  const value = useMemo(() => ({ prefs, update }), [prefs, update])

  return (
    <Ctx.Provider value={value}>
      {/* Cambiar moneda u ocultación vuelve a montar la interfaz para repintar todas las cifras */}
      <FormatScope key={`${prefs.currency}-${prefs.hideAmounts}`}>{children}</FormatScope>
    </Ctx.Provider>
  )
}

function FormatScope({ children }: { children: ReactNode }) {
  return <>{children}</>
}

export function usePreferences(): PreferencesState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('usePreferences debe usarse dentro de PreferencesProvider')
  return ctx
}
