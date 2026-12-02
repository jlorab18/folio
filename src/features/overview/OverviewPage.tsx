import { Link } from 'react-router-dom'
import { ArrowRight, Minus, Plus, Split } from 'lucide-react'
import { Amount, Button, Eyebrow, Stat, StatGrid } from '@/components/ui'
import { SectionTitle } from '@/components/layout/PageHeader'
import { useActions } from '@/app/ActionsProvider'
import { useFolio } from '@/data/FolioDataProvider'
import { EnvelopeRow } from '@/features/envelopes/EnvelopeRow'
import { StarterEnvelopes } from '@/features/envelopes/StarterEnvelopes'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { daysLeftInMonth, formatMonth } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { DistributionBar } from './DistributionBar'

export function OverviewPage() {
  const { activeEnvelopes, summary, transactions, envelopesById } = useFolio()
  const { newEntry, allocate, editEnvelope, editEntry } = useActions()
  const hasEnvelopes = activeEnvelopes.length > 0

  return (
    <div className="flex flex-col gap-14">
      {/* Cifra protagonista */}
      <section className="flex flex-col gap-8 border-b border-ink pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Eyebrow className="mb-4">Disponible · {formatMonth()}</Eyebrow>
          <Amount cents={summary.total} size="display" className="tracking-[-0.04em]" />
        </div>
        <div className="grid grid-cols-3 gap-2 lg:flex">
          <Button size="lg" onClick={() => newEntry({ type: 'expense' })}>
            <Minus size={16} strokeWidth={1.5} /> Gasto
          </Button>
          <Button size="lg" variant="secondary" onClick={() => newEntry({ type: 'income' })}>
            <Plus size={16} strokeWidth={1.5} /> Ingreso
          </Button>
          <Button size="lg" variant="secondary" onClick={allocate} disabled={!hasEnvelopes}>
            <Split size={16} strokeWidth={1.5} /> Repartir
          </Button>
        </div>
      </section>

      {!hasEnvelopes ? (
        <StarterEnvelopes />
      ) : (
        <>
          {/* Distribución */}
          <section className="flex flex-col gap-5">
            <SectionTitle
              aside={
                summary.unassigned > 0 && (
                  <button
                    type="button"
                    onClick={allocate}
                    className="num inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-strong hover:text-ink"
                  >
                    Repartir {formatMoney(summary.unassigned)}
                    <ArrowRight size={14} strokeWidth={1.5} />
                  </button>
                )
              }
            >
              Distribución
            </SectionTitle>
            <DistributionBar envelopes={activeEnvelopes} unassigned={summary.unassigned} />
          </section>

          {/* Cifras del mes */}
          <StatGrid>
            <Stat label="Ingresos del mes" cents={summary.monthIncome} />
            <Stat label="Gastado este mes" cents={summary.monthExpense} />
            <Stat
              label="Puedes ahorrar"
              cents={summary.monthMargin}
              note={summary.monthIncome > 0 ? `Quedan ${daysLeftInMonth()} días` : 'Registra tus ingresos'}
            />
            <Stat label="Ahorro acumulado" cents={summary.savings} marker="var(--folio-ahorro)" />
          </StatGrid>

          {/* Sobres + actividad */}
          <div className="grid gap-14 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-12">
            <section>
              <SectionTitle
                aside={
                  <Link to="/sobres" className="text-[13px] text-muted hover:text-ink">
                    Gestionar
                  </Link>
                }
              >
                Sobres
              </SectionTitle>
              <ul>
                {activeEnvelopes.map((e) => (
                  <EnvelopeRow
                    key={e.id}
                    envelope={e}
                    selectLabel="Registrar gasto"
                    onSelect={() => newEntry({ type: 'expense', envelopeId: e.id })}
                    onEdit={() => editEnvelope(e)}
                  />
                ))}
              </ul>
              <p className="mt-3 text-[12px] text-muted">Pulsa un sobre para registrar un gasto en él.</p>
            </section>

            <section>
              <SectionTitle
                aside={
                  <Link to="/movimientos" className="text-[13px] text-muted hover:text-ink">
                    Ver todo
                  </Link>
                }
              >
                Últimos movimientos
              </SectionTitle>
              {transactions.length === 0 ? (
                <p className="py-6 text-sm text-muted">Aún no hay movimientos.</p>
              ) : (
                <ul>
                  {transactions.slice(0, 6).map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} envelopesById={envelopesById} onClick={() => editEntry(tx)} />
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
