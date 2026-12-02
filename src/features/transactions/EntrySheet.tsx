import { useState, type FormEvent } from 'react'
import { ArrowDown, Trash2 } from 'lucide-react'
import { Button, Eyebrow, Field, Input, MoneyInput, Segmented, Sheet } from '@/components/ui'
import * as api from '@/data/api'
import { useFolio } from '@/data/FolioDataProvider'
import { todayISO } from '@/lib/dates'
import { centsToInput, formatMoney, parseMoney } from '@/lib/money'
import type { Transaction, TransactionType } from '@/types/domain'
import { EnvelopePicker, UNASSIGNED } from '../envelopes/EnvelopePicker'
import { TYPE_LABEL } from './labels'

export interface EntryPreset {
  type?: Exclude<TransactionType, 'allocation'>
  envelopeId?: string
}

interface EntrySheetProps {
  open: boolean
  onClose: () => void
  preset?: EntryPreset
  transaction?: Transaction
  /** Tras guardar un ingreso nuevo: permite encadenar el reparto */
  onIncomeSaved: () => void
}

export function EntrySheet({ open, onClose, preset, transaction, onIncomeSaved }: EntrySheetProps) {
  const editing = !!transaction
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={editing ? 'Editar movimiento' : 'Nuevo movimiento'}
      title={editing ? TYPE_LABEL[transaction.type] : 'Registrar'}
    >
      <EntryForm preset={preset} transaction={transaction} onDone={onClose} onIncomeSaved={onIncomeSaved} />
    </Sheet>
  )
}

type NewType = Exclude<TransactionType, 'allocation'>

function EntryForm({
  preset,
  transaction: tx,
  onDone,
  onIncomeSaved,
}: {
  preset?: EntryPreset
  transaction?: Transaction
  onDone: () => void
  onIncomeSaved: () => void
}) {
  const { activeEnvelopes, unassigned, mutate } = useFolio()
  const editing = !!tx

  const [type, setType] = useState<TransactionType>(tx?.type ?? preset?.type ?? 'expense')
  const [amount, setAmount] = useState(tx ? centsToInput(tx.amount) : '')
  const [from, setFrom] = useState<string | null>(
    tx ? (tx.envelope_id ?? UNASSIGNED) : (preset?.envelopeId ?? activeEnvelopes[0]?.id ?? UNASSIGNED),
  )
  const [to, setTo] = useState<string | null>(tx?.to_envelope_id ?? null)
  const [description, setDescription] = useState(tx?.description ?? '')
  const [date, setDate] = useState(tx?.occurred_on ?? todayISO())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cents = parseMoney(amount)
  const envelopeId = from === UNASSIGNED ? null : from

  const validation = (() => {
    if (!cents) return 'Introduce un importe.'
    if (type === 'allocation' && !envelopeId) return 'Elige un sobre.'
    if (type === 'transfer') {
      if (!envelopeId || !to) return 'Elige origen y destino.'
      if (envelopeId === to) return 'El origen y el destino deben ser distintos.'
    }
    return null
  })()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (validation || !cents) return setError(validation)
    setBusy(true)
    const payload: api.TransactionInput = {
      type,
      amount: cents,
      envelope_id: type === 'income' ? null : envelopeId,
      to_envelope_id: type === 'transfer' ? to : null,
      description: description.trim() || null,
      occurred_on: date,
    }
    const err = await mutate(() => (tx ? api.updateTransaction(tx.id, payload) : api.createTransactions([payload])))
    setBusy(false)
    if (err) return setError(err)
    if (!editing && type === 'income' && activeEnvelopes.length > 0) onIncomeSaved()
    else onDone()
  }

  async function onDelete() {
    if (!tx || !confirm('¿Eliminar este movimiento?')) return
    setBusy(true)
    const err = await mutate(() => api.deleteTransaction(tx.id))
    setBusy(false)
    if (err) return setError(err)
    onDone()
  }

  const selected = activeEnvelopes.find((e) => e.id === envelopeId)
  const remainingAfter =
    type === 'expense' && cents
      ? (envelopeId ? (selected?.balance ?? 0) : unassigned) -
        cents +
        // Al editar, el importe original ya está descontado del mismo sobre
        (tx?.type === 'expense' && tx.envelope_id === envelopeId ? tx.amount : 0)
      : null

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7">
      {!editing && (
        <Segmented<NewType>
          label="Tipo de movimiento"
          value={type as NewType}
          onChange={(t) => {
            setType(t)
            setError(null)
          }}
          options={[
            { value: 'expense', label: 'Gasto' },
            { value: 'income', label: 'Ingreso' },
            { value: 'transfer', label: 'Mover' },
          ]}
        />
      )}

      <div className="flex flex-col gap-2">
        <Eyebrow>Importe</Eyebrow>
        <MoneyInput size="xl" value={amount} onChange={setAmount} data-autofocus aria-label="Importe" />
        {remainingAfter !== null && (
          <p className="num text-[13px] text-muted">
            Quedarán <span className={remainingAfter < 0 ? 'text-negative' : 'text-ink'}>{formatMoney(remainingAfter)}</span>
            {' en '}
            {selected?.name ?? 'Sin asignar'}
          </p>
        )}
      </div>

      {type === 'income' && (
        <p className="border-l-2 border-brand pl-3 text-sm text-muted">
          El ingreso entra en <span className="text-ink">Sin asignar</span>. Después podrás repartirlo entre tus sobres.
        </p>
      )}

      {(type === 'expense' || type === 'allocation') && (
        <div className="flex flex-col gap-2">
          <Eyebrow>{type === 'expense' ? 'Pagado desde' : 'Sobre'}</Eyebrow>
          <EnvelopePicker
            label="Sobre"
            envelopes={activeEnvelopes}
            value={from}
            onChange={setFrom}
            unassigned={type === 'expense' ? unassigned : undefined}
          />
        </div>
      )}

      {type === 'transfer' && (
        <div className="flex flex-col gap-3">
          <Eyebrow>Desde</Eyebrow>
          <EnvelopePicker label="Sobre de origen" envelopes={activeEnvelopes} value={from} onChange={setFrom} />
          <ArrowDown size={16} strokeWidth={1.5} className="mx-auto text-muted" aria-hidden />
          <Eyebrow>Hacia</Eyebrow>
          <EnvelopePicker label="Sobre de destino" envelopes={activeEnvelopes} value={to} onChange={setTo} exclude={from} />
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto] gap-4">
        <Field label="Concepto">
          {(id) => (
            <Input
              id={id}
              value={description}
              maxLength={140}
              placeholder={type === 'income' ? 'Nómina' : 'Opcional'}
              onChange={(e) => setDescription(e.target.value)}
            />
          )}
        </Field>
        <Field label="Fecha">
          {(id) => <Input id={id} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
      </div>

      {error && <p className="text-sm text-negative">{error}</p>}

      <div className="flex gap-3 border-t border-border pt-5">
        {editing && (
          <Button variant="danger" size="lg" onClick={onDelete} disabled={busy} aria-label="Eliminar">
            <Trash2 size={16} strokeWidth={1.5} />
          </Button>
        )}
        <Button type="submit" size="lg" block disabled={busy || !!validation}>
          {busy
            ? 'Guardando…'
            : editing
              ? 'Guardar cambios'
              : type === 'income' && activeEnvelopes.length > 0
                ? 'Guardar y repartir'
                : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}
