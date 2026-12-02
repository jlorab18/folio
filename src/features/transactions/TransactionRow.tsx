import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight, Split } from 'lucide-react'
import { Amount, Swatch } from '@/components/ui'
import type { Envelope, Transaction } from '@/types/domain'
import { TYPE_LABEL } from './labels'

const ICONS = {
  income: ArrowDownLeft,
  expense: ArrowUpRight,
  allocation: Split,
  transfer: ArrowRightLeft,
}

interface Props {
  tx: Transaction
  envelopesById: Map<string, Envelope>
  onClick: () => void
}

export function TransactionRow({ tx, envelopesById, onClick }: Props) {
  const from = tx.envelope_id ? envelopesById.get(tx.envelope_id) : undefined
  const to = tx.to_envelope_id ? envelopesById.get(tx.to_envelope_id) : undefined
  const Icon = ICONS[tx.type]

  const where =
    tx.type === 'income'
      ? 'Sin asignar'
      : tx.type === 'transfer'
        ? `${from?.name ?? '—'} → ${to?.name ?? '—'}`
        : (from?.name ?? 'Sin asignar')

  const title = tx.description || (tx.type === 'expense' ? (from?.name ?? 'Gasto') : TYPE_LABEL[tx.type])
  // Solo ingresos y gastos cambian el total; repartos y traspasos solo redistribuyen.
  const cents = tx.type === 'expense' ? -tx.amount : tx.amount
  const neutral = tx.type === 'allocation' || tx.type === 'transfer'

  return (
    <li className="border-b border-border">
      <button
        type="button"
        onClick={onClick}
        className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 py-3 text-left transition-colors hover:bg-surface sm:px-2"
      >
        <span className="grid size-8 place-items-center border border-border text-muted">
          <Icon size={14} strokeWidth={1.5} />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px]">{title}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
            {from && tx.type !== 'transfer' && <Swatch kind={from.kind} className="size-2" />}
            <span className="truncate">
              {TYPE_LABEL[tx.type]} · {where}
            </span>
          </span>
        </span>
        <Amount cents={cents} size="md" signed={tx.type === 'income'} muted={neutral} />
      </button>
    </li>
  )
}
