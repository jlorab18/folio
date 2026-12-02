import { useMemo, useState, type FormEvent } from 'react'
import { Amount, Button, Eyebrow, MoneyInput, Sheet, Swatch } from '@/components/ui'
import * as api from '@/data/api'
import { useFolio } from '@/data/FolioDataProvider'
import { startOfMonthISO, todayISO } from '@/lib/dates'
import { KIND_META } from '@/lib/envelopeKinds'
import { centsToInput, formatMoney, parseMoney } from '@/lib/money'
import type { Cents } from '@/types/domain'

export function AllocateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Sin asignar → sobres" title="Repartir">
      <AllocateForm onDone={onClose} />
    </Sheet>
  )
}

function AllocateForm({ onDone }: { onDone: () => void }) {
  const { activeEnvelopes, unassigned, transactions, mutate } = useFolio()
  const [values, setValues] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Lo que ya ha recibido cada sobre este mes (repartos + traspasos entrantes)
  const fundedThisMonth = useMemo(() => {
    const start = startOfMonthISO()
    const map = new Map<string, Cents>()
    for (const t of transactions) {
      if (t.occurred_on < start) continue
      const id = t.type === 'allocation' ? t.envelope_id : t.type === 'transfer' ? t.to_envelope_id : null
      if (id) map.set(id, (map.get(id) ?? 0) + t.amount)
    }
    return map
  }, [transactions])

  const parsed = activeEnvelopes.map((e) => ({ envelope: e, cents: parseMoney(values[e.id] ?? '') ?? 0 }))
  const total = parsed.reduce((s, p) => s + p.cents, 0)
  const remaining = unassigned - total
  const over = remaining < 0

  function fillTargets() {
    let pool = unassigned
    const next: Record<string, string> = {}
    for (const e of activeEnvelopes) {
      const missing = Math.max(0, e.monthly_target - (fundedThisMonth.get(e.id) ?? 0))
      const give = Math.min(missing, Math.max(0, pool))
      pool -= give
      next[e.id] = centsToInput(give)
    }
    setValues(next)
  }

  function giveRest(id: string) {
    const current = parseMoney(values[id] ?? '') ?? 0
    setValues((v) => ({ ...v, [id]: centsToInput(Math.max(0, current + remaining)) }))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (over) return setError('No puedes repartir más de lo que tienes sin asignar.')
    const date = todayISO()
    const rows = parsed
      .filter((p) => p.cents > 0)
      .map((p) => ({ type: 'allocation' as const, amount: p.cents, envelope_id: p.envelope.id, occurred_on: date }))
    if (rows.length === 0) return setError('Introduce al menos un importe.')
    setBusy(true)
    const err = await mutate(() => api.createTransactions(rows))
    setBusy(false)
    if (err) return setError(err)
    onDone()
  }

  if (activeEnvelopes.length === 0) {
    return <p className="text-muted">Crea al menos un sobre para poder repartir tu dinero.</p>
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      {/* Saldo por repartir, en vivo */}
      <div className="flex flex-col gap-3">
        <Eyebrow>Por repartir</Eyebrow>
        <Amount cents={remaining} size="xl" />
        <PreviewBar parsed={parsed} unassigned={unassigned} />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={fillTargets}>
            Completar objetivos del mes
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setValues({})} disabled={total === 0}>
            Limpiar
          </Button>
        </div>
      </div>

      <ul className="border-t border-border">
        {parsed.map(({ envelope: e }, i) => {
          const funded = fundedThisMonth.get(e.id) ?? 0
          const missing = Math.max(0, e.monthly_target - funded)
          return (
            <li key={e.id} className="grid grid-cols-[1fr_9rem] items-center gap-4 border-b border-border py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Swatch kind={e.kind} />
                  <span className="truncate font-medium">{e.name}</span>
                </div>
                <p className="num mt-1 text-[13px] text-muted">
                  {e.monthly_target > 0
                    ? missing > 0
                      ? `Faltan ${formatMoney(missing)} del objetivo`
                      : 'Objetivo del mes cubierto'
                    : `Saldo ${formatMoney(e.balance)}`}
                  {remaining > 0 && (
                    <>
                      {' · '}
                      <button
                        type="button"
                        onClick={() => giveRest(e.id)}
                        className="text-ink underline decoration-border underline-offset-2 hover:decoration-ink"
                      >
                        + resto
                      </button>
                    </>
                  )}
                </p>
              </div>
              <MoneyInput
                aria-label={`Importe para ${e.name}`}
                value={values[e.id] ?? ''}
                onChange={(v) => setValues((s) => ({ ...s, [e.id]: v }))}
                data-autofocus={i === 0 ? true : undefined}
              />
            </li>
          )
        })}
      </ul>

      {(error || over) && (
        <p className="text-sm text-negative">{error ?? 'Estás repartiendo más de lo disponible.'}</p>
      )}

      <Button type="submit" size="lg" block disabled={busy || total === 0 || over}>
        {busy ? 'Guardando…' : total > 0 ? `Repartir ${formatMoney(total)}` : 'Repartir'}
      </Button>
    </form>
  )
}

/** Vista previa de cómo queda repartido el dinero sin asignar. */
function PreviewBar({
  parsed,
  unassigned,
}: {
  parsed: { envelope: { id: string; kind: keyof typeof KIND_META }; cents: Cents }[]
  unassigned: Cents
}) {
  const base = Math.max(unassigned, parsed.reduce((s, p) => s + p.cents, 0), 1)
  return (
    <div className="flex h-2 w-full border border-border bg-surface" aria-hidden>
      {parsed
        .filter((p) => p.cents > 0)
        .map((p) => (
          <span
            key={p.envelope.id}
            className="h-full transition-[width]"
            style={{ width: `${(p.cents / base) * 100}%`, background: KIND_META[p.envelope.kind].color }}
          />
        ))}
    </div>
  )
}
