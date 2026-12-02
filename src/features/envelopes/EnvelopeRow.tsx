import { Pencil } from 'lucide-react'
import { Amount, Meter, Swatch } from '@/components/ui'
import { KIND_META } from '@/lib/envelopeKinds'
import { formatMoney } from '@/lib/money'
import type { EnvelopeWithStats } from '@/types/domain'

interface Props {
  envelope: EnvelopeWithStats
  /** Acción principal al pulsar la fila (p. ej. registrar un gasto) */
  onSelect: () => void
  onEdit: () => void
  selectLabel: string
}

/**
 * Fila de sobre: identidad, consumo del mes frente al objetivo y saldo.
 * Pulsar la fila lanza la acción principal; el lápiz edita.
 */
export function EnvelopeRow({ envelope: e, onSelect, onEdit, selectLabel }: Props) {
  const hasTarget = e.monthly_target > 0
  const ratio = hasTarget ? e.spentThisMonth / e.monthly_target : 0
  return (
    <li className="group relative border-b border-border">
      <button
        type="button"
        onClick={onSelect}
        aria-label={`${selectLabel}: ${e.name}`}
        className="grid w-full grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 py-4 pr-10 text-left transition-colors hover:bg-surface sm:grid-cols-[minmax(0,14rem)_1fr_auto] sm:px-2 sm:pr-12"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <Swatch kind={e.kind} />
            <span className="truncate font-medium">{e.name}</span>
          </div>
          <span className="eyebrow mt-1 block pl-[22px]">{KIND_META[e.kind].label}</span>
        </div>

        <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
          {hasTarget ? (
            <>
              <Meter value={ratio} color={KIND_META[e.kind].color} label={`Gastado de ${e.name}`} />
              <p className="num mt-1.5 text-[12px] text-muted">
                {formatMoney(e.spentThisMonth)} de {formatMoney(e.monthly_target)} este mes
              </p>
            </>
          ) : (
            <p className="num text-[12px] text-muted">
              {e.spentThisMonth > 0 ? `${formatMoney(e.spentThisMonth)} gastado este mes` : 'Sin objetivo mensual'}
            </p>
          )}
        </div>

        <Amount cents={e.balance} size="lg" className="justify-self-end" />
      </button>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Editar ${e.name}`}
        className="absolute top-4 right-0 grid size-8 place-items-center text-muted opacity-100 transition-opacity hover:text-ink sm:top-1/2 sm:-translate-y-1/2 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
      >
        <Pencil size={14} strokeWidth={1.5} />
      </button>
    </li>
  )
}
