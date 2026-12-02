import { useMemo, useState, type FormEvent } from 'react'
import { RotateCcw, Trash2 } from 'lucide-react'
import { Amount, Button, Eyebrow, MoneyInput, Segmented, Select, Sheet, Swatch } from '@/components/ui'
import * as api from '@/data/api'
import { useFolio } from '@/data/FolioDataProvider'
import { formatMonthKey, lastMonthKeys, monthKey, monthRange, todayISO } from '@/lib/dates'
import { centsToInput, formatMoney, parseMoney } from '@/lib/money'
import type { Cents, Transaction } from '@/types/domain'

type Mode = 'edit' | 'clear'

/** Meses disponibles: los que folio tiene en memoria (últimos 12). */
const MONTHS = 12

export function MonthAdjustSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Restablecer y editar" title="Ajustar mes">
      <MonthAdjust onDone={onClose} />
    </Sheet>
  )
}

function MonthAdjust({ onDone }: { onDone: () => void }) {
  const { transactions } = useFolio()
  const months = useMemo(() => lastMonthKeys(MONTHS).reverse(), [])
  const [month, setMonth] = useState(months[0])
  const [mode, setMode] = useState<Mode>('edit')

  const monthTx = useMemo(() => transactions.filter((t) => monthKey(t.occurred_on) === month), [transactions, month])

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <Eyebrow>Mes</Eyebrow>
        <Select aria-label="Mes" value={month} onChange={(e) => setMonth(e.target.value)} className="capitalize">
          {months.map((k) => (
            <option key={k} value={k}>
              {formatMonthKey(k)}
            </option>
          ))}
        </Select>
      </div>

      <Segmented<Mode>
        label="Qué quieres hacer"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'edit', label: 'Editar reparto' },
          { value: 'clear', label: 'Vaciar mes' },
        ]}
      />

      {/* key: al cambiar de mes se reinician los valores editados */}
      {mode === 'edit' ? (
        <EditAllocations key={month} month={month} monthTx={monthTx} onDone={onDone} />
      ) : (
        <ClearMonth key={month} month={month} monthTx={monthTx} onDone={onDone} />
      )}
    </div>
  )
}

/** Edita (o pone a cero) cuánto se repartió a cada sobre en el mes. */
function EditAllocations({ month, monthTx, onDone }: { month: string; monthTx: Transaction[]; onDone: () => void }) {
  const { envelopes, unassigned, mutate } = useFolio()

  const allocations = monthTx.filter((t) => t.type === 'allocation')
  const original = useMemo(() => {
    const map = new Map<string, Cents>()
    for (const t of allocations) if (t.envelope_id) map.set(t.envelope_id, (map.get(t.envelope_id) ?? 0) + t.amount)
    return map
  }, [allocations])

  // Sobres activos + archivados que recibieron dinero ese mes
  const rows = envelopes.filter((e) => !e.archived || original.has(e.id))
  const initial = () => Object.fromEntries(rows.map((e) => [e.id, centsToInput(original.get(e.id) ?? 0)]))
  const [values, setValues] = useState<Record<string, string>>(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parsed = rows.map((e) => ({ envelope: e, cents: parseMoney(values[e.id] ?? '') ?? 0 }))
  const invalid = rows.some((e) => (values[e.id] ?? '').trim() !== '' && parseMoney(values[e.id]) === null)
  const oldTotal = allocations.reduce((s, t) => s + t.amount, 0)
  const newTotal = parsed.reduce((s, p) => s + p.cents, 0)
  const available = unassigned + oldTotal - newTotal
  const changed = parsed.some((p) => p.cents !== (original.get(p.envelope.id) ?? 0))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (invalid) return setError('Hay algún importe que no es válido.')
    if (available < 0) return setError('Estás repartiendo más de lo que tienes disponible.')
    const { from } = monthRange(month)
    // Mes en curso: con fecha de hoy. Meses pasados: el día 1 de ese mes.
    const date = month === monthKey(todayISO()) ? todayISO() : from
    const newRows = parsed
      .filter((p) => p.cents > 0)
      .map((p) => ({ type: 'allocation' as const, amount: p.cents, envelope_id: p.envelope.id, occurred_on: date }))
    setBusy(true)
    const err = await mutate(() => api.replaceAllocations(allocations.map((t) => t.id), newRows))
    setBusy(false)
    if (err) return setError(err)
    onDone()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Eyebrow>Disponible para repartir</Eyebrow>
        <Amount cents={available} size="xl" />
        <p className="num text-[13px] text-muted">
          Repartido en el mes: {formatMoney(oldTotal)} → <span className="text-ink">{formatMoney(newTotal)}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setValues(Object.fromEntries(rows.map((e) => [e.id, ''])))}
            disabled={newTotal === 0}
          >
            Poner todo a 0
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setValues(initial())} disabled={!changed}>
            <RotateCcw size={14} strokeWidth={1.5} /> Valores originales
          </Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted">No tienes sobres.</p>
      ) : (
        <ul className="border-t border-border">
          {parsed.map(({ envelope: e, cents }) => {
            const before = original.get(e.id) ?? 0
            const balanceAfter = e.balance - before + cents
            return (
              <li key={e.id} className="grid grid-cols-[1fr_9rem] items-center gap-4 border-b border-border py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Swatch kind={e.kind} />
                    <span className="truncate font-medium">{e.name}</span>
                  </div>
                  <p className="num mt-1 text-[13px] text-muted">
                    Antes {formatMoney(before)}
                    {balanceAfter < 0 && (
                      <span className="text-negative"> · el sobre quedaría en {formatMoney(balanceAfter)}</span>
                    )}
                  </p>
                </div>
                <MoneyInput
                  aria-label={`Reparto de ${e.name}`}
                  value={values[e.id] ?? ''}
                  onChange={(v) => setValues((s) => ({ ...s, [e.id]: v }))}
                />
              </li>
            )
          })}
        </ul>
      )}

      <p className="border-l-2 border-brand pl-3 text-[13px] text-muted">
        Lo que quites vuelve a <span className="text-ink">Sin asignar</span>. Tus ingresos y gastos no cambian.
      </p>

      {error && <p className="text-sm text-negative">{error}</p>}

      <Button type="submit" size="lg" block disabled={busy || !changed || invalid || available < 0}>
        {busy ? 'Guardando…' : 'Guardar reparto'}
      </Button>
    </form>
  )
}

/** Borra todos los movimientos del mes, con resumen previo y confirmación. */
function ClearMonth({ month, monthTx, onDone }: { month: string; monthTx: Transaction[]; onDone: () => void }) {
  const { unassigned, mutate } = useFolio()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sum = (type: Transaction['type']) => {
    const list = monthTx.filter((t) => t.type === type)
    return { count: list.length, total: list.reduce((s, t) => s + t.amount, 0) }
  }
  const income = sum('income')
  const allocation = sum('allocation')
  const expense = sum('expense')
  const transfer = sum('transfer')
  const unassignedExpense = monthTx
    .filter((t) => t.type === 'expense' && !t.envelope_id)
    .reduce((s, t) => s + t.amount, 0)
  // Efecto en Sin asignar al borrar: se pierden ingresos, vuelven repartos y gastos sin sobre
  const unassignedAfter = unassigned - income.total + allocation.total + unassignedExpense
  const label = formatMonthKey(month)

  async function onClear() {
    if (!confirm(`¿Borrar los ${monthTx.length} movimientos de ${label}? No se puede deshacer.`)) return
    setBusy(true)
    const { from, to } = monthRange(month)
    const err = await mutate(() => api.deleteTransactionsBetween(from, to))
    setBusy(false)
    if (err) return setError(err)
    onDone()
  }

  if (monthTx.length === 0) {
    return <p className="text-sm text-muted">No hay movimientos en {label}. Ya está vacío.</p>
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Eyebrow className="mb-2">Se borrará</Eyebrow>
        <dl className="num border-t border-border text-sm">
          <SummaryRow label="Ingresos" count={income.count} total={income.total} />
          <SummaryRow label="Repartos" count={allocation.count} total={allocation.total} />
          <SummaryRow label="Gastos" count={expense.count} total={expense.total} />
          <SummaryRow label="Traspasos entre sobres" count={transfer.count} total={transfer.total} />
        </dl>
      </div>

      <p className="num text-[13px] text-muted">
        Sin asignar pasará de {formatMoney(unassigned)} a{' '}
        <span className={unassignedAfter < 0 ? 'text-negative' : 'text-ink'}>{formatMoney(unassignedAfter)}</span>.
      </p>

      {unassignedAfter < 0 && (
        <p className="border-l-2 border-negative pl-3 text-[13px] text-muted">
          Parte del dinero de este mes ya está repartido en meses posteriores. Si lo borras, Sin asignar quedará en
          negativo hasta que lo corrijas.
        </p>
      )}

      {error && <p className="text-sm text-negative">{error}</p>}

      <Button variant="danger" size="lg" block onClick={onClear} disabled={busy}>
        <Trash2 size={16} strokeWidth={1.5} />
        {busy ? 'Borrando…' : `Vaciar ${label}`}
      </Button>
      <p className="-mt-3 text-[12px] text-muted">Tus sobres no se borran, solo los movimientos de ese mes.</p>
    </div>
  )
}

function SummaryRow({ label, count, total }: { label: string; count: number; total: Cents }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5">
      <dt>
        {label} <span className="text-muted">· {count}</span>
      </dt>
      <dd className={count === 0 ? 'text-muted' : ''}>{formatMoney(total)}</dd>
    </div>
  )
}
