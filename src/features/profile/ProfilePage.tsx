import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LogOut } from 'lucide-react'
import {
  Amount,
  Button,
  Field,
  FormFooter,
  Input,
  Segmented,
  Stat,
  StatGrid,
  Swatch,
  type FormMessage,
} from '@/components/ui'
import { PageHeader, SectionTitle } from '@/components/layout/PageHeader'
import { useFolio } from '@/data/FolioDataProvider'
import { monthlySeries, spentByEnvelope } from '@/data/selectors'
import { useAuth } from '@/features/auth/AuthProvider'
import { getProfile, updateName } from '@/features/auth/profile'
import { formatMonth, formatMonthShort, startOfMonthISO, toISODate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'

export function ProfilePage() {
  const { session, signOut } = useAuth()
  const profile = getProfile(session?.user)
  const memberSince = session?.user.created_at ? formatMonth(new Date(session.user.created_at)) : null

  return (
    <>
      <PageHeader eyebrow="Perfil" title={profile.fullName || 'Tu perfil'} />

      <div className="flex flex-col gap-14">
        {/* Identidad */}
        <section className="flex items-center gap-5">
          <span
            aria-hidden
            className="grid size-16 shrink-0 place-items-center bg-ink text-xl font-medium tracking-tight text-bg"
          >
            {profile.initials || '·'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-medium">{profile.fullName || 'Sin nombre'}</p>
            <p className="truncate text-sm text-muted">{profile.email}</p>
            {memberSince && <p className="eyebrow mt-1">En folio desde {memberSince}</p>}
          </div>
        </section>

        <GeneralSummary />

        <div className="grid gap-14 lg:grid-cols-2 lg:gap-12">
          <NameForm initialFirst={profile.firstName} initialLast={profile.lastName} />
          <section>
            <SectionTitle>Cuenta</SectionTitle>
            <Link
              to="/ajustes"
              className="flex items-center justify-between border-b border-border py-4 transition-colors hover:text-brand-strong"
            >
              <span>
                <span className="block font-medium">Contraseña y personalización</span>
                <span className="block text-[13px] text-muted">Cambia tu contraseña, el tema o la moneda</span>
              </span>
              <ArrowRight size={16} strokeWidth={1.5} />
            </Link>
          </section>
        </div>

        <section>
          <SectionTitle>Sesión</SectionTitle>
          <div className="pt-5">
            <Button variant="secondary" onClick={() => void signOut()}>
              <LogOut size={16} strokeWidth={1.5} /> Cerrar sesión
            </Button>
          </div>
        </section>
      </div>
    </>
  )
}

type Period = '12' | '3' | '1'

const PERIODS: { value: Period; label: string }[] = [
  { value: '12', label: '12 meses' },
  { value: '3', label: '3 meses' },
  { value: '1', label: 'Último mes' },
]

/** Resumen general de sobres y gastos en el periodo elegido (meses naturales, incluido el actual). */
function GeneralSummary() {
  const { activeEnvelopes, summary, transactions } = useFolio()
  const [period, setPeriod] = useState<Period>('12')
  const months = Number(period)
  const single = months === 1

  const stats = useMemo(() => {
    const now = new Date()
    const fromISO = toISODate(new Date(now.getFullYear(), now.getMonth() - (months - 1), 1))
    const series = monthlySeries(transactions, months)
    const income = series.reduce((s, p) => s + p.income, 0)
    const expense = series.reduce((s, p) => s + p.expense, 0)
    const monthsWithData = series.filter((p) => p.income > 0 || p.expense > 0).length || 1
    const peak = series.reduce((max, p) => (p.expense > max.expense ? p : max), series[0])
    const byEnvelope = spentByEnvelope(transactions, fromISO)
    const thisMonthByEnvelope = spentByEnvelope(transactions, startOfMonthISO())
    const top = [...activeEnvelopes].sort((a, b) => (byEnvelope.get(b.id) ?? 0) - (byEnvelope.get(a.id) ?? 0))[0]
    return {
      income,
      expense,
      // En un solo mes, la media es diaria (días transcurridos del mes)
      average: Math.round(single ? expense / now.getDate() : expense / monthsWithData),
      peak,
      top: top && (byEnvelope.get(top.id) ?? 0) > 0 ? top : null,
      byEnvelope,
      thisMonthByEnvelope,
      movements: transactions.filter((t) => t.occurred_on >= fromISO).length,
    }
  }, [transactions, activeEnvelopes, months, single])

  const periodLabel = single ? 'este mes' : `${months} meses`

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 border-b border-border pb-3 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="eyebrow text-ink!">Resumen general</h2>
        <Segmented<Period>
          label="Periodo del resumen"
          value={period}
          onChange={setPeriod}
          options={PERIODS}
          className="sm:w-80"
        />
      </div>

      <StatGrid>
        <Stat label="Disponible" cents={summary.total} note="Hoy" />
        <Stat label="Ahorro acumulado" cents={summary.savings} marker="var(--folio-ahorro)" note="Hoy" />
        <Stat label="Ingresos" cents={stats.income} note={capitalize(periodLabel)} />
        <Stat label="Gastos" cents={stats.expense} note={capitalize(periodLabel)} />
        <Stat label={single ? 'Gasto medio diario' : 'Gasto medio mensual'} cents={stats.average} />
        {single ? (
          <Stat label="Balance del mes" cents={stats.income - stats.expense} note="Ingresos − gastos" />
        ) : (
          <Stat
            label="Mes con más gasto"
            value={
              stats.peak.expense > 0 ? <span className="capitalize">{formatMonthShort(stats.peak.key)}</span> : '—'
            }
            note={stats.peak.expense > 0 ? formatMoney(stats.peak.expense) : undefined}
          />
        )}
        <Stat
          label="Sobre con más gasto"
          value={<span className="block truncate text-lg">{stats.top?.name ?? '—'}</span>}
          note={stats.top ? formatMoney(stats.byEnvelope.get(stats.top.id) ?? 0) : undefined}
        />
        <Stat label="Sobres activos" value={activeEnvelopes.length} note={`${stats.movements} movimientos`} />
      </StatGrid>

      {/* Tabla por sobre */}
      {activeEnvelopes.length > 0 && (
        <div className="overflow-x-auto">
          <table className="num w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="eyebrow border-b border-ink">
                <th className="py-3 font-medium">Sobre</th>
                <th className="py-3 text-right font-medium">Saldo</th>
                {!single && <th className="py-3 text-right font-medium">Gastado este mes</th>}
                <th className="py-3 text-right font-medium">Gastado {periodLabel}</th>
                <th className="w-32 py-3 pl-6 font-medium">% del gasto</th>
              </tr>
            </thead>
            <tbody>
              {activeEnvelopes.map((e) => {
                const spent = stats.byEnvelope.get(e.id) ?? 0
                const share = stats.expense > 0 ? spent / stats.expense : 0
                return (
                  <tr key={e.id} className="border-b border-border">
                    <td className="py-3">
                      <span className="flex items-center gap-2.5">
                        <Swatch kind={e.kind} />
                        {e.name}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <Amount cents={e.balance} size="sm" />
                    </td>
                    {!single && (
                      <td className="py-3 text-right text-muted">
                        {formatMoney(stats.thisMonthByEnvelope.get(e.id) ?? 0)}
                      </td>
                    )}
                    <td className="py-3 text-right">{formatMoney(spent)}</td>
                    <td className="py-3 pl-6">
                      <span className="flex items-center gap-2">
                        <span className="h-1.5 flex-1 bg-border">
                          <span className="block h-full bg-ink" style={{ width: `${share * 100}%` }} />
                        </span>
                        <span className="w-9 text-right text-[12px] text-muted">{Math.round(share * 100)}%</span>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function NameForm({ initialFirst, initialLast }: { initialFirst: string; initialLast: string }) {
  const [first, setFirst] = useState(initialFirst)
  const [last, setLast] = useState(initialLast)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<FormMessage | null>(null)
  const dirty = first.trim() !== initialFirst || last.trim() !== initialLast

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!first.trim()) return setMessage({ ok: false, text: 'El nombre no puede estar vacío.' })
    setBusy(true)
    try {
      await updateName(first, last)
      setMessage({ ok: true, text: 'Datos guardados.' })
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'No se pudo guardar.' })
    }
    setBusy(false)
  }

  return (
    <section>
      <SectionTitle>Datos personales</SectionTitle>
      <form onSubmit={onSubmit} className="flex flex-col gap-5 pt-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nombre">
            {(id) => (
              <Input id={id} autoComplete="given-name" value={first} onChange={(e) => setFirst(e.target.value)} />
            )}
          </Field>
          <Field label="Apellidos">
            {(id) => (
              <Input id={id} autoComplete="family-name" value={last} onChange={(e) => setLast(e.target.value)} />
            )}
          </Field>
        </div>
        <FormFooter busy={busy} disabled={!dirty} label="Guardar datos" message={message} />
      </form>
    </section>
  )
}
