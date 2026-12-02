import { useState, type FormEvent, type ReactNode } from 'react'
import { LogOut } from 'lucide-react'
import { Button, Field, FormFooter, Kbd, PasswordInput, Segmented, Select, type FormMessage } from '@/components/ui'
import { PageHeader, SectionTitle } from '@/components/layout/PageHeader'
import { useAuth } from '@/features/auth/AuthProvider'
import { getProfile, updatePassword } from '@/features/auth/profile'
import { CURRENCIES, currencySymbol, type CurrencyCode } from '@/lib/money'
import { PalettePicker } from './PalettePicker'
import { usePreferences } from './PreferencesProvider'
import type { ThemePref } from './theme'

export function SettingsPage() {
  return (
    <>
      <PageHeader eyebrow="Ajustes" title="Ajustes" />
      <div className="flex flex-col gap-14">
        <Appearance />
        <Personalization />
        <Accessibility />
        <PasswordForm />
        <SessionSection />
      </div>
    </>
  )
}

const SHORTCUTS: { keys: string[]; action: string }[] = [
  { keys: ['G'], action: 'Registrar un gasto' },
  { keys: ['I'], action: 'Registrar un ingreso' },
  { keys: ['R'], action: 'Repartir el dinero sin asignar' },
  { keys: ['Esc'], action: 'Cerrar el panel abierto' },
]

function Accessibility() {
  return (
    <section>
      <SectionTitle>Accesibilidad</SectionTitle>
      <div className="grid gap-4 border-b border-border py-5 sm:grid-cols-[1fr_20rem] sm:gap-10">
        <div>
          <p className="font-medium">Atajos de teclado</p>
          <p className="mt-1 max-w-md text-[13px] text-muted">
            En el ordenador, pulsa estas teclas desde cualquier pantalla para ir más rápido. No funcionan mientras
            escribes en un campo.
          </p>
        </div>
        <dl className="border-t border-border">
          {SHORTCUTS.map((s) => (
            <div key={s.action} className="flex items-center justify-between gap-4 border-b border-border py-2.5">
              <dt className="text-sm">{s.action}</dt>
              <dd className="flex gap-1">
                {s.keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function SessionSection() {
  const { session, signOut } = useAuth()
  return (
    <section>
      <SectionTitle>Sesión</SectionTitle>
      <div className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Has iniciado sesión como <span className="text-ink">{getProfile(session?.user).email}</span>
        </p>
        <Button variant="secondary" onClick={() => void signOut()}>
          <LogOut size={16} strokeWidth={1.5} /> Cerrar sesión
        </Button>
      </div>
    </section>
  )
}

/** Modo (claro/oscuro/sistema) y paleta: dos controles independientes. */
function Appearance() {
  const { prefs, update } = usePreferences()
  const [error, setError] = useState<string | null>(null)

  async function save(patch: Parameters<typeof update>[0]) {
    setError(await update(patch))
  }

  return (
    <section>
      <SectionTitle>Apariencia</SectionTitle>
      <SettingRow title="Modo" description="Claro, oscuro o el mismo que tu dispositivo.">
        <Segmented<ThemePref>
          label="Modo"
          value={prefs.theme}
          onChange={(theme) => void save({ theme })}
          options={[
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
            { value: 'system', label: 'Sistema' },
          ]}
        />
      </SettingRow>
      <div className="flex flex-col gap-4 border-b border-border py-5">
        <div>
          <p className="font-medium">Paleta</p>
          <p className="mt-1 max-w-md text-[13px] text-muted">
            Los colores de folio. Cada paleta tiene su versión clara y oscura, y se adapta al modo elegido.
          </p>
        </div>
        <PalettePicker value={prefs.palette} onChange={(palette) => void save({ palette })} />
      </div>
      {error && <p className="mt-4 text-sm text-negative">No se pudo guardar en tu cuenta: {error}</p>}
    </section>
  )
}

function Personalization() {
  const { prefs, update } = usePreferences()
  const [error, setError] = useState<string | null>(null)

  async function save(patch: Parameters<typeof update>[0]) {
    setError(await update(patch))
  }

  return (
    <section>
      <SectionTitle>Personalización</SectionTitle>
      <div>
        <SettingRow
          title="Moneda"
          description="Cambia el símbolo con el que se muestran los importes. No convierte las cantidades ya registradas."
        >
          <Select
            aria-label="Moneda"
            value={prefs.currency}
            onChange={(e) => void save({ currency: e.target.value as CurrencyCode })}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label} ({c.code})
              </option>
            ))}
          </Select>
        </SettingRow>

        <SettingRow
          title="Ocultar importes"
          description={`Sustituye las cifras por •••• ${currencySymbol()} para usar folio delante de otras personas.`}
        >
          <Segmented<'show' | 'hide'>
            label="Ocultar importes"
            value={prefs.hideAmounts ? 'hide' : 'show'}
            onChange={(v) => void save({ hideAmounts: v === 'hide' })}
            options={[
              { value: 'show', label: 'Mostrar' },
              { value: 'hide', label: 'Ocultar' },
            ]}
          />
        </SettingRow>
      </div>
      {error && <p className="mt-4 text-sm text-negative">No se pudo guardar en tu cuenta: {error}</p>}
      <p className="mt-4 text-[12px] text-muted">Los cambios se aplican al instante y se guardan en tu cuenta.</p>
    </section>
  )
}

/** Fila de ajuste: texto a la izquierda, control a la derecha (apilado en móvil). */
function SettingRow({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="grid gap-4 border-b border-border py-5 sm:grid-cols-[1fr_20rem] sm:items-center sm:gap-10">
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 max-w-md text-[13px] text-muted">{description}</p>
      </div>
      {children}
    </div>
  )
}

function PasswordForm() {
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<FormMessage | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (password.length < 6) return setMessage({ ok: false, text: 'Mínimo 6 caracteres.' })
    if (password !== repeat) return setMessage({ ok: false, text: 'Las contraseñas no coinciden.' })
    setBusy(true)
    try {
      await updatePassword(password)
      setPassword('')
      setRepeat('')
      setMessage({ ok: true, text: 'Contraseña actualizada.' })
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'No se pudo cambiar.' })
    }
    setBusy(false)
  }

  return (
    <section>
      <SectionTitle>Contraseña</SectionTitle>
      <form onSubmit={onSubmit} className="flex max-w-2xl flex-col gap-5 pt-5">
        <p className="text-[13px] text-muted">
          Por seguridad, tu contraseña actual se guarda cifrada y no se puede mostrar. Aquí puedes cambiarla.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nueva contraseña">
            {(id) => (
              <PasswordInput
                id={id}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>
          <Field label="Repetir contraseña">
            {(id) => (
              <PasswordInput
                id={id}
                autoComplete="new-password"
                value={repeat}
                onChange={(e) => setRepeat(e.target.value)}
              />
            )}
          </Field>
        </div>
        <FormFooter busy={busy} disabled={!password || !repeat} label="Cambiar contraseña" message={message} />
      </form>
    </section>
  )
}
