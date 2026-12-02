import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui'
import { AppShell } from '@/components/layout/AppShell'
import { Logo, TAGLINE } from '@/components/layout/Logo'
import { FolioDataProvider, useFolio } from '@/data/FolioDataProvider'
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider'
import { LoginPage } from '@/features/auth/LoginPage'
import { EnvelopesPage } from '@/features/envelopes/EnvelopesPage'
import { OverviewPage } from '@/features/overview/OverviewPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { PreferencesProvider } from '@/features/settings/PreferencesProvider'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { TransactionsPage } from '@/features/transactions/TransactionsPage'
import { isSupabaseConfigured } from '@/lib/supabase'
import { ActionsProvider } from './ActionsProvider'

// Recharts solo se descarga al abrir Análisis
const AnalysisPage = lazy(() =>
  import('@/features/analysis/AnalysisPage').then((m) => ({ default: m.AnalysisPage })),
)

export function App() {
  if (!isSupabaseConfigured) return <SetupNotice />
  return (
    <AuthProvider>
      <BrowserRouter>
        <AuthGate />
      </BrowserRouter>
    </AuthProvider>
  )
}

/** Marca de sesión del navegador: la primera vez que se abre folio en esta pestaña. */
const STARTED_KEY = 'folio-started'

/**
 * folio siempre empieza en Resumen: al abrirse en una pestaña nueva y al
 * iniciar sesión. Recargar la página mantiene la pantalla actual.
 */
function useStartOnOverview(signedIn: boolean | null) {
  const navigate = useNavigate()
  const previous = useRef<boolean | null>(null)

  useEffect(() => {
    if (signedIn === null) return // aún cargando la sesión
    const was = previous.current
    previous.current = signedIn
    if (!signedIn) return

    let firstOpen = false
    try {
      firstOpen = !sessionStorage.getItem(STARTED_KEY)
      sessionStorage.setItem(STARTED_KEY, '1')
    } catch {
      /* sin almacenamiento: solo aplica al iniciar sesión */
    }
    const justSignedIn = was === false
    if (firstOpen || justSignedIn) navigate('/', { replace: true })
  }, [signedIn, navigate])
}

function AuthGate() {
  const { session, loading } = useAuth()
  useStartOnOverview(loading ? null : !!session)
  if (loading) return <Splash />
  if (!session) return <LoginPage />
  return (
    // La key fuerza un estado limpio si cambia el usuario
    <FolioDataProvider key={session.user.id}>
      <PreferencesProvider>
        <ActionsProvider>
          <DataGate />
        </ActionsProvider>
      </PreferencesProvider>
    </FolioDataProvider>
  )
}

function DataGate() {
  const { status, error, refresh } = useFolio()
  if (status === 'loading') return <Splash />
  if (status === 'error') {
    return (
      <Centered>
        <p className="eyebrow mb-3">Error</p>
        <p className="text-lg font-medium">No se pudieron cargar tus datos.</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <Button className="mt-6" variant="secondary" onClick={() => void refresh()}>
          Reintentar
        </Button>
      </Centered>
    )
  }
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<OverviewPage />} />
        <Route path="sobres" element={<EnvelopesPage />} />
        <Route path="movimientos" element={<TransactionsPage />} />
        <Route
          path="analisis"
          element={
            <Suspense fallback={null}>
              <AnalysisPage />
            </Suspense>
          }
        />
        <Route path="perfil" element={<ProfilePage />} />
        <Route path="ajustes" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}

function Splash() {
  return (
    <div className="grid min-h-dvh animate-fade-in place-items-center">
      <Logo />
    </div>
  )
}

function SetupNotice() {
  return (
    <Centered>
      <Logo size="lg" />
      <p className="mt-3 text-muted">{TAGLINE}</p>
      <div className="mt-10 border-t border-ink pt-6">
        <p className="eyebrow mb-3">Configuración pendiente</p>
        <p>Falta conectar Supabase. Crea un archivo <code className="font-mono text-sm">.env</code> a partir de
          <code className="font-mono text-sm"> .env.example</code> con:</p>
        <pre className="mt-4 overflow-x-auto border border-border bg-surface p-4 font-mono text-[13px]">
          VITE_SUPABASE_URL=…{'\n'}VITE_SUPABASE_ANON_KEY=…
        </pre>
        <p className="mt-4 text-sm text-muted">
          Después aplica <code className="font-mono">supabase/migrations/0001_init.sql</code> en el editor SQL de tu
          proyecto y reinicia el servidor de desarrollo.
        </p>
      </div>
    </Centered>
  )
}
