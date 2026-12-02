import { useMemo, useState } from 'react'
import { CalendarCog, Plus } from 'lucide-react'
import { Amount, Button, EmptyState, Segmented, Select } from '@/components/ui'
import { PageHeader } from '@/components/layout/PageHeader'
import { useActions } from '@/app/ActionsProvider'
import { useFolio } from '@/data/FolioDataProvider'
import { formatDayLabel } from '@/lib/dates'
import type { Transaction } from '@/types/domain'
import { TransactionRow } from './TransactionRow'

type Filter = 'all' | 'expense' | 'income' | 'moves'

const MATCH: Record<Filter, (t: Transaction) => boolean> = {
  all: () => true,
  expense: (t) => t.type === 'expense',
  income: (t) => t.type === 'income',
  moves: (t) => t.type === 'allocation' || t.type === 'transfer',
}

export function TransactionsPage() {
  const { transactions, envelopes, envelopesById } = useFolio()
  const { newEntry, editEntry, adjustMonth } = useActions()
  const [filter, setFilter] = useState<Filter>('all')
  const [envelope, setEnvelope] = useState('')

  const groups = useMemo(() => {
    const list = transactions.filter(
      (t) => MATCH[filter](t) && (!envelope || t.envelope_id === envelope || t.to_envelope_id === envelope),
    )
    const byDay = new Map<string, Transaction[]>()
    for (const t of list) {
      const day = byDay.get(t.occurred_on)
      if (day) day.push(t)
      else byDay.set(t.occurred_on, [t])
    }
    return [...byDay.entries()]
  }, [transactions, filter, envelope])

  return (
    <>
      <PageHeader
        eyebrow="Últimos 12 meses"
        title="Movimientos"
        actions={
          <>
            <Button variant="ghost" onClick={adjustMonth} disabled={transactions.length === 0}>
              <CalendarCog size={16} strokeWidth={1.5} /> Ajustar mes
            </Button>
            <Button onClick={() => newEntry()}>
              <Plus size={16} strokeWidth={1.5} /> Nuevo movimiento
            </Button>
          </>
        }
      />

      <div className="mb-8 grid gap-3 sm:grid-cols-[1fr_16rem]">
        <Segmented<Filter>
          label="Filtrar por tipo"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Todos' },
            { value: 'expense', label: 'Gastos' },
            { value: 'income', label: 'Ingresos' },
            { value: 'moves', label: 'Repartos' },
          ]}
        />
        <Select aria-label="Filtrar por sobre" value={envelope} onChange={(e) => setEnvelope(e.target.value)} className="h-10">
          <option value="">Todos los sobres</option>
          {envelopes.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
              {e.archived ? ' (archivado)' : ''}
            </option>
          ))}
        </Select>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title="No hay movimientos"
          description={
            transactions.length === 0
              ? 'Empieza registrando tu primer ingreso.'
              : 'Ningún movimiento coincide con el filtro.'
          }
          action={
            transactions.length === 0 && <Button onClick={() => newEntry({ type: 'income' })}>Registrar ingreso</Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map(([day, items]) => {
            const net = items.reduce(
              (s, t) => s + (t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0),
              0,
            )
            return (
              <section key={day}>
                <div className="flex items-baseline justify-between border-b border-ink pb-2">
                  <h2 className="eyebrow text-ink!">{formatDayLabel(day)}</h2>
                  {net !== 0 && <Amount cents={net} size="sm" signed muted={net > 0} />}
                </div>
                <ul>
                  {items.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} envelopesById={envelopesById} onClick={() => editEntry(tx)} />
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
