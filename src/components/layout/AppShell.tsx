import { Link, NavLink, Outlet } from 'react-router-dom'
import { BarChart3, LayoutGrid, ListOrdered, LogOut, Mail, Plus, Settings, UserRound } from 'lucide-react'
import { useActions } from '@/app/ActionsProvider'
import { useAuth } from '@/features/auth/AuthProvider'
import { getProfile } from '@/features/auth/profile'
import { cn } from '@/lib/cn'
import { Logo, TAGLINE } from './Logo'

const NAV = [
  { to: '/', label: 'Resumen', icon: LayoutGrid, end: true },
  { to: '/sobres', label: 'Sobres', icon: Mail },
  { to: '/movimientos', label: 'Movimientos', icon: ListOrdered },
  { to: '/analisis', label: 'Análisis', icon: BarChart3 },
]

/** La barra inferior móvil solo tiene sitio para las cuatro secciones principales. */
const SIDEBAR_NAV = [
  ...NAV,
  { to: '/perfil', label: 'Perfil', icon: UserRound },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]

export function AppShell() {
  const { session, signOut } = useAuth()
  const profile = getProfile(session?.user)
  const { newEntry } = useActions()

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      {/* Barra lateral · escritorio */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border lg:flex">
        <div className="border-b border-border px-6 py-6">
          <HomeLink />
          <p className="mt-2 text-[13px] leading-snug text-muted">{TAGLINE}</p>
        </div>
        <nav className="flex flex-col py-3" aria-label="Principal">
          {SIDEBAR_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 border-l-2 px-6 py-2.5 text-sm transition-colors',
                  isActive ? 'border-ink font-medium text-ink' : 'border-transparent text-muted hover:text-ink',
                )
              }
            >
              <Icon size={16} strokeWidth={1.5} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="px-6 pt-3">
          <button
            type="button"
            onClick={() => newEntry()}
            className="flex h-10 w-full items-center justify-between border border-ink bg-ink px-4 text-sm font-medium text-bg transition-colors hover:border-brand-strong hover:bg-brand-strong"
          >
            Nuevo movimiento
            <Plus size={16} strokeWidth={1.5} />
          </button>
          <p className="mt-3 text-[12px] text-muted">
            Atajos: <Kbd>G</Kbd> gasto · <Kbd>I</Kbd> ingreso · <Kbd>R</Kbd> repartir
          </p>
        </div>
        <div className="mt-auto flex items-stretch border-t border-border">
          <NavLink
            to="/perfil"
            className="flex min-w-0 flex-1 items-center gap-3 py-4 pr-2 pl-6 transition-colors hover:bg-surface"
          >
            <Initials text={profile.initials} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{profile.fullName || 'Tu perfil'}</span>
              <span className="block truncate text-[12px] text-muted">{profile.email}</span>
            </span>
          </NavLink>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="grid w-12 shrink-0 place-items-center border-l border-border text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <LogOut size={16} strokeWidth={1.5} />
          </button>
        </div>
      </aside>

      {/* Cabecera · móvil y tablet */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-bg px-5 sm:px-6 lg:hidden">
        <HomeLink />
        <div className="flex items-center gap-1">
          <NavLink
            to="/ajustes"
            aria-label="Ajustes"
            className="grid size-9 place-items-center border border-transparent hover:border-border"
          >
            <Settings size={16} strokeWidth={1.5} />
          </NavLink>
          <NavLink to="/perfil" aria-label="Perfil" className="ml-1">
            <Initials text={profile.initials} />
          </NavLink>
        </div>
      </header>

      <main className="min-w-0 pb-24 lg:pb-0">
        <div className="mx-auto w-full max-w-[var(--folio-max-width)] px-5 py-8 sm:px-6 sm:py-10 lg:px-12 lg:py-14">
          <Outlet />
        </div>
      </main>

      {/* Navegación inferior · móvil y tablet */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-ink bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV.slice(0, 2).map((item) => (
          <BottomLink key={item.to} {...item} />
        ))}
        <button
          type="button"
          onClick={() => newEntry()}
          aria-label="Nuevo movimiento"
          className="grid h-16 place-items-center border-x border-ink bg-ink text-bg"
        >
          <Plus size={22} strokeWidth={1.5} />
        </button>
        {NAV.slice(2).map((item) => (
          <BottomLink key={item.to} {...item} />
        ))}
      </nav>
    </div>
  )
}

function BottomLink({ to, label, icon: Icon, end }: (typeof NAV)[number]) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex h-16 flex-col items-center justify-center gap-1 text-[11px] transition-colors',
          isActive ? 'font-medium text-ink' : 'text-muted',
        )
      }
    >
      <Icon size={18} strokeWidth={1.5} />
      {label}
    </NavLink>
  )
}

function Kbd({ children }: { children: string }) {
  return <kbd className="border border-border px-1 font-mono text-[11px] text-ink">{children}</kbd>
}

function Initials({ text }: { text: string }) {
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center bg-ink text-[12px] font-medium text-bg">
      {text || '·'}
    </span>
  )
}

/** El logo lleva siempre al Resumen. */
function HomeLink() {
  return (
    <Link to="/" aria-label="folio. Ir al Resumen" title="Ir al Resumen" className="inline-block transition-opacity hover:opacity-70">
      <Logo />
    </Link>
  )
}
