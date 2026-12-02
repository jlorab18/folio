import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import { Amount, Eyebrow, Meter, Swatch } from '@/components/ui'
import { PageHeader, SectionTitle } from '@/components/layout/PageHeader'
import { useFolio } from '@/data/FolioDataProvider'
import { monthlySeries, spendingByKind, type MonthPoint } from '@/data/selectors'
import { formatMonth, formatMonthShort } from '@/lib/dates'
import { KIND_META } from '@/lib/envelopeKinds'
import { formatMoney, formatMoneyCompact } from '@/lib/money'

const MONTHS = 6
const INCOME = 'var(--folio-brand)'
const EXPENSE = 'var(--folio-ink)'

export function AnalysisPage() {
  const { transactions, envelopesById, activeEnvelopes } = useFolio()
  const series = useMemo(() => monthlySeries(transactions, MONTHS), [transactions])
  const byKind = useMemo(() => spendingByKind(transactions, envelopesById), [transactions, envelopesById])

  const totals = series.reduce((a, p) => ({ income: a.income + p.income, expense: a.expense + p.expense }), {
    income: 0,
    expense: 0,
  })
  const savingsRate = totals.income > 0 ? (totals.income - totals.expense) / totals.income : null
  const monthSpent = byKind.reduce((s, k) => s + k.amount, 0)
  const withTarget = activeEnvelopes.filter((e) => e.monthly_target > 0)

  return (
    <>
      <PageHeader eyebrow={`Últimos ${MONTHS} meses`} title="Análisis" />

      <div className="flex flex-col gap-14">
        {/* Titulares */}
        <section className="grid grid-cols-1 border-y border-border sm:grid-cols-3">
          <Headline label="Ingresos" value={<Amount cents={totals.income} size="xl" />} />
          <Headline label="Gastos" value={<Amount cents={totals.expense} size="xl" />} />
          <Headline
            label="Tasa de ahorro"
            value={
              <span className="num text-4xl font-medium">
                {savingsRate === null ? '—' : `${Math.round(savingsRate * 100)}`}
                {savingsRate !== null && <span className="text-xl text-muted">&nbsp;%</span>}
              </span>
            }
          />
        </section>

        {/* Ingresos vs gastos */}
        <section>
          <SectionTitle
            aside={
              <div className="flex gap-4 text-[12px]">
                <LegendKey color={INCOME} label="Ingresos" />
                <LegendKey color={EXPENSE} label="Gastos" />
              </div>
            }
          >
            Ingresos y gastos por mes
          </SectionTitle>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--folio-border)" />
                <XAxis
                  dataKey="key"
                  tickFormatter={formatMonthShort}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--folio-ink)' }}
                  tick={{ fill: 'var(--folio-muted)', fontSize: 12 }}
                />
                <YAxis
                  tickFormatter={(v: number) => formatMoneyCompact(v)}
                  tickLine={false}
                  axisLine={false}
                  width={72}
                  tick={{ fill: 'var(--folio-muted)', fontSize: 12, fontFamily: 'var(--folio-font-sans)' }}
                />
                <Tooltip content={MonthTooltip} cursor={{ fill: 'var(--folio-ink)', fillOpacity: 0.04 }} />
                <Bar dataKey="income" name="Ingresos" fill={INCOME} isAnimationActive={false} />
                <Bar dataKey="expense" name="Gastos" fill={EXPENSE} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-muted hover:text-ink">Ver como tabla</summary>
            <table className="num mt-3 w-full text-left">
              <thead>
                <tr className="eyebrow border-b border-ink">
                  <th className="py-2 font-medium">Mes</th>
                  <th className="py-2 text-right font-medium">Ingresos</th>
                  <th className="py-2 text-right font-medium">Gastos</th>
                  <th className="py-2 text-right font-medium">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {series.map((p) => (
                  <tr key={p.key} className="border-b border-border">
                    <td className="py-2 capitalize">{formatMonthShort(p.key)}</td>
                    <td className="py-2 text-right">{formatMoney(p.income)}</td>
                    <td className="py-2 text-right">{formatMoney(p.expense)}</td>
                    <td className="py-2 text-right">{formatMoney(p.income - p.expense)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>

        <div className="grid gap-14 lg:grid-cols-2 lg:gap-12">
          {/* Gasto por categoría */}
          <section>
            <SectionTitle aside={<span className="text-[12px] text-muted capitalize">{formatMonth()}</span>}>
              Gasto por categoría
            </SectionTitle>
            {byKind.length === 0 ? (
              <p className="py-6 text-sm text-muted">Sin gastos este mes.</p>
            ) : (
              <ul>
                {byKind.map(({ kind, amount }) => {
                  const share = amount / monthSpent
                  return (
                    <li key={kind} className="border-b border-border py-3">
                      <div className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="flex items-center gap-2.5">
                          <Swatch kind={kind} />
                          {KIND_META[kind].label}
                        </span>
                        <span className="flex items-baseline gap-4">
                          <span className="num text-muted">{Math.round(share * 100)}&nbsp;%</span>
                          <Amount cents={amount} size="sm" />
                        </span>
                      </div>
                      <div className="mt-2 h-3 bg-transparent">
                        <div className="h-full" style={{ width: `${share * 100}%`, background: KIND_META[kind].color }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Objetivos */}
          <section>
            <SectionTitle aside={<span className="text-[12px] text-muted">Gastado / objetivo</span>}>
              Cumplimiento de objetivos
            </SectionTitle>
            {withTarget.length === 0 ? (
              <p className="py-6 text-sm text-muted">Define objetivos mensuales en tus sobres para seguirlos aquí.</p>
            ) : (
              <ul>
                {withTarget.map((e) => {
                  const ratio = e.spentThisMonth / e.monthly_target
                  return (
                    <li key={e.id} className="border-b border-border py-3">
                      <div className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Swatch kind={e.kind} />
                          <span className="truncate">{e.name}</span>
                        </span>
                        <span className={`num ${ratio > 1 ? 'text-negative' : 'text-muted'}`}>
                          {formatMoney(e.spentThisMonth)} / {formatMoney(e.monthly_target)}
                        </span>
                      </div>
                      <Meter
                        value={ratio}
                        color={KIND_META[e.kind].color}
                        className="mt-2 h-1.5"
                        label={`Gastado de ${e.name}`}
                      />
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

function Headline({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-border py-6 sm:border-l sm:px-6 sm:first:border-l-0 sm:first:pl-0 max-sm:not-first:border-t">
      <Eyebrow>{label}</Eyebrow>
      {value}
    </div>
  )
}

function LegendKey({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-muted">
      <span aria-hidden className="inline-block size-2.5" style={{ background: color }} />
      {label}
    </span>
  )
}

function MonthTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload as MonthPoint
  return (
    <div className="num min-w-44 border border-ink bg-surface px-3 py-2.5 text-[13px]">
      <p className="eyebrow mb-2 text-ink! capitalize">{formatMonthShort(String(label))}</p>
      <Row color={INCOME} label="Ingresos" value={formatMoney(p.income)} />
      <Row color={EXPENSE} label="Gastos" value={formatMoney(p.expense)} />
      <div className="mt-1.5 flex justify-between border-t border-border pt-1.5">
        <span className="text-muted">Diferencia</span>
        <span>{formatMoney(p.income - p.expense)}</span>
      </div>
    </div>
  )
}

function Row({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-0.5">
      <span className="flex items-center gap-1.5 text-muted">
        <span aria-hidden className="inline-block size-2" style={{ background: color }} />
        {label}
      </span>
      <span>{value}</span>
    </div>
  )
}
