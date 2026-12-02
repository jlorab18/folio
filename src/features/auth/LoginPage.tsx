import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button, Field, Input, PasswordInput, Segmented } from '@/components/ui'
import { Logo, TAGLINE } from '@/components/layout/Logo'
import { KIND_META } from '@/lib/envelopeKinds'
import { supabase } from '@/lib/supabase'
import { ENVELOPE_KINDS } from '@/types/domain'

type Mode = 'signin' | 'signup'

const ERRORS: Record<string, string> = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'User already registered': 'Ya existe una cuenta con este correo.',
  'Email not confirmed': 'Confirma tu correo antes de entrar.',
}

export function LoginPage() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    const { data, error } =
      mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            // El enlace de confirmación vuelve a esta misma app (sea cual sea el puerto o dominio)
            options: {
              emailRedirectTo: window.location.origin,
              data: { first_name: firstName.trim(), last_name: lastName.trim() },
            },
          })
    setBusy(false)
    if (error) return setError(ERRORS[error.message] ?? error.message)
    if (mode === 'signup' && !data.session) {
      setNotice('Te hemos enviado un correo para confirmar la cuenta.')
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,28rem)]">
      {/* Columna editorial */}
      <section className="flex flex-col justify-between border-b border-border p-6 sm:p-10 lg:border-r lg:border-b-0 lg:p-14">
        <Logo size="lg" />
        <div className="mt-16 lg:mt-0">
          <p className="max-w-xl text-3xl leading-[1.1] font-medium tracking-tight sm:text-5xl">{TAGLINE}</p>
          <p className="mt-6 max-w-md text-muted">
            Reparte tus ingresos en sobres, registra lo que gastas y entiende de un vistazo cuánto tienes, dónde está y
            cuánto puedes ahorrar.
          </p>
          {/* Muestra de la paleta de sobres como franja geométrica */}
          <div className="mt-10 flex h-3 max-w-md" aria-hidden>
            {ENVELOPE_KINDS.filter((k) => k !== 'otros').map((k) => (
              <span key={k} className={`flex-1 ${KIND_META[k].bg}`} />
            ))}
          </div>
        </div>
        <p className="eyebrow mt-16 lg:mt-0">Sin bancos. Sin tarjetas. Solo tu plan.</p>
      </section>

      {/* Formulario */}
      <section className="flex items-center bg-surface p-6 sm:p-10">
        <form onSubmit={onSubmit} className="flex w-full flex-col gap-6">
          <Segmented<Mode>
            label="Modo de acceso"
            value={mode}
            onChange={(m) => {
              setMode(m)
              setError(null)
              setNotice(null)
            }}
            options={[
              { value: 'signin', label: 'Entrar' },
              { value: 'signup', label: 'Crear cuenta' },
            ]}
          />
          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Nombre">
                {(id) => (
                  <Input
                    id={id}
                    autoComplete="given-name"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                )}
              </Field>
              <Field label="Apellidos">
                {(id) => (
                  <Input
                    id={id}
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                )}
              </Field>
            </div>
          )}
          <Field label="Correo electrónico">
            {(id) => (
              <Input
                id={id}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}
          </Field>
          <Field label="Contraseña" hint={mode === 'signup' ? 'Mínimo 6 caracteres.' : undefined} error={error}>
            {(id) => (
              <PasswordInput
                id={id}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>
          {notice && <p className="border-l-2 border-brand pl-3 text-sm">{notice}</p>}
          <Button type="submit" size="lg" block disabled={busy}>
            {busy ? 'Un momento…' : mode === 'signin' ? 'Entrar' : 'Crear cuenta'}
            {!busy && <ArrowRight size={16} strokeWidth={1.5} />}
          </Button>
        </form>
      </section>
    </div>
  )
}
