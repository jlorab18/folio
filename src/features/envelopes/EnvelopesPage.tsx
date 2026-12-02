import { useState } from 'react'
import { ArrowDown, ArrowUp, CalendarCog, Plus } from 'lucide-react'
import { Amount, Button, Swatch } from '@/components/ui'
import { PageHeader, SectionTitle } from '@/components/layout/PageHeader'
import { useActions } from '@/app/ActionsProvider'
import * as api from '@/data/api'
import { useFolio } from '@/data/FolioDataProvider'
import { KIND_META } from '@/lib/envelopeKinds'
import { formatMoney } from '@/lib/money'
import type { EnvelopeWithStats } from '@/types/domain'
import { StarterEnvelopes } from './StarterEnvelopes'

export function EnvelopesPage() {
  const { envelopes, activeEnvelopes, summary, mutate } = useFolio()
  const { editEnvelope, allocate, adjustMonth } = useActions()
  const [moving, setMoving] = useState(false)
  const archived = envelopes.filter((e) => e.archived)

  /** Intercambia la posición de dos sobres contiguos y normaliza el orden. */
  async function move(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= activeEnvelopes.length) return
    const order = [...activeEnvelopes]
    ;[order[index], order[target]] = [order[target], order[index]]
    setMoving(true)
    await mutate(() =>
      Promise.all(
        order.map((e, i) => (e.sort_order === i ? null : api.updateEnvelope(e.id, { sort_order: i }))).filter(Boolean),
      ),
    )
    setMoving(false)
  }

  const coverage = summary.monthIncome > 0 ? summary.monthTargets / summary.monthIncome : null

  return (
    <>
      <PageHeader
        eyebrow={`${activeEnvelopes.length} sobres activos`}
        title="Sobres"
        actions={
          <>
            <Button variant="ghost" onClick={adjustMonth} disabled={envelopes.length === 0}>
              <CalendarCog size={16} strokeWidth={1.5} /> Ajustar mes
            </Button>
            <Button variant="secondary" onClick={allocate} disabled={activeEnvelopes.length === 0}>
              Repartir
            </Button>
            <Button onClick={() => editEnvelope()}>
              <Plus size={16} strokeWidth={1.5} /> Nuevo sobre
            </Button>
          </>
        }
      />

      {activeEnvelopes.length === 0 && archived.length === 0 ? (
        <StarterEnvelopes />
      ) : (
        <div className="flex flex-col gap-14">
          <section>
            {/* Cabecera de tabla (solo escritorio) */}
            <div className="eyebrow hidden grid-cols-[4rem_1fr_10rem_10rem_10rem] gap-4 border-b border-ink pb-3 sm:grid">
              <span>Orden</span>
              <span>Sobre</span>
              <span className="text-right">Objetivo / mes</span>
              <span className="text-right">Gastado mes</span>
              <span className="text-right">Saldo</span>
            </div>
            <ul>
              {activeEnvelopes.map((e, i) => (
                <ManageRow
                  key={e.id}
                  envelope={e}
                  onEdit={() => editEnvelope(e)}
                  onUp={i > 0 ? () => move(i, -1) : undefined}
                  onDown={i < activeEnvelopes.length - 1 ? () => move(i, 1) : undefined}
                  disabled={moving}
                />
              ))}
            </ul>
            <dl className="num mt-6 grid gap-2 text-sm sm:grid-cols-3 sm:gap-8">
              <div className="flex justify-between gap-4 border-b border-border pb-2 sm:block sm:border-0">
                <dt className="eyebrow">Objetivos mensuales</dt>
                <dd className="sm:mt-1">{formatMoney(summary.monthTargets)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-border pb-2 sm:block sm:border-0">
                <dt className="eyebrow">Ingresos del mes</dt>
                <dd className="sm:mt-1">{formatMoney(summary.monthIncome)}</dd>
              </div>
              <div className="flex justify-between gap-4 sm:block">
                <dt className="eyebrow">Cobertura</dt>
                <dd className="sm:mt-1">
                  {coverage === null ? '—' : `${Math.round(coverage * 100)} % de tus ingresos tiene propósito`}
                </dd>
              </div>
            </dl>
          </section>

          {archived.length > 0 && (
            <section>
              <SectionTitle>Archivados</SectionTitle>
              <ul>
                {archived.map((e) => (
                  <li key={e.id} className="border-b border-border">
                    <button
                      type="button"
                      onClick={() => editEnvelope(e)}
                      className="flex w-full items-center gap-3 py-3 text-left text-muted transition-colors hover:text-ink sm:px-2"
                    >
                      <Swatch kind={e.kind} />
                      {e.name}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  )
}

function ManageRow({
  envelope: e,
  onEdit,
  onUp,
  onDown,
  disabled,
}: {
  envelope: EnvelopeWithStats
  onEdit: () => void
  onUp?: () => void
  onDown?: () => void
  disabled: boolean
}) {
  return (
    <li className="grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-border py-3 sm:grid-cols-[4rem_1fr_10rem_10rem_10rem]">
      <div className="flex">
        <OrderButton label={`Subir ${e.name}`} onClick={onUp} disabled={disabled}>
          <ArrowUp size={14} strokeWidth={1.5} />
        </OrderButton>
        <OrderButton label={`Bajar ${e.name}`} onClick={onDown} disabled={disabled}>
          <ArrowDown size={14} strokeWidth={1.5} />
        </OrderButton>
      </div>
      <button type="button" onClick={onEdit} className="min-w-0 text-left hover:text-brand-strong">
        <span className="flex items-center gap-2.5">
          <Swatch kind={e.kind} />
          <span className="truncate font-medium">{e.name}</span>
        </span>
        <span className="eyebrow mt-0.5 block pl-[22px]">{KIND_META[e.kind].label}</span>
      </button>
      <span className="num hidden text-right text-sm sm:block">
        {e.monthly_target > 0 ? formatMoney(e.monthly_target) : '—'}
      </span>
      <span className="num hidden text-right text-sm text-muted sm:block">{formatMoney(e.spentThisMonth)}</span>
      <Amount cents={e.balance} size="md" className="justify-self-end font-medium" />
    </li>
  )
}

function OrderButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick?: () => void
  disabled: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={!onClick || disabled}
      className="grid size-8 place-items-center border border-transparent text-muted transition-colors hover:border-border hover:text-ink disabled:opacity-25 disabled:hover:border-transparent"
    >
      {children}
    </button>
  )
}
