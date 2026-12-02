/**
 * Cálculos puros sobre el estado. Sin efectos ni llamadas de red,
 * para poder reutilizarlos en cualquier vista.
 */
import { lastMonthKeys, monthKey, startOfMonthISO } from '@/lib/dates'
import type { Cents, Envelope, EnvelopeKind, EnvelopeWithStats, Transaction } from '@/types/domain'

export function withStats(
  envelopes: Envelope[],
  balances: Map<string, Cents>,
  transactions: Transaction[],
): EnvelopeWithStats[] {
  const monthStart = startOfMonthISO()
  const spent = new Map<string, Cents>()
  for (const t of transactions) {
    if (t.type === 'expense' && t.envelope_id && t.occurred_on >= monthStart) {
      spent.set(t.envelope_id, (spent.get(t.envelope_id) ?? 0) + t.amount)
    }
  }
  return envelopes.map((e) => ({
    ...e,
    balance: balances.get(e.id) ?? 0,
    spentThisMonth: spent.get(e.id) ?? 0,
  }))
}

export interface Summary {
  /** Todo el dinero registrado: sobres + sin asignar */
  total: Cents
  unassigned: Cents
  inEnvelopes: Cents
  savings: Cents
  monthIncome: Cents
  monthExpense: Cents
  /** Ingresos − gastos del mes */
  monthMargin: Cents
  /** Lo que queda en sobres de gasto tras cubrir lo que falta de sus objetivos del mes */
  monthTargets: Cents
}

export function summarize(envelopes: EnvelopeWithStats[], unassigned: Cents, transactions: Transaction[]): Summary {
  const active = envelopes.filter((e) => !e.archived)
  const inEnvelopes = envelopes.reduce((s, e) => s + e.balance, 0)
  const savings = active.filter((e) => e.kind === 'ahorro').reduce((s, e) => s + e.balance, 0)
  const monthStart = startOfMonthISO()
  let monthIncome = 0
  let monthExpense = 0
  for (const t of transactions) {
    if (t.occurred_on < monthStart) continue
    if (t.type === 'income') monthIncome += t.amount
    if (t.type === 'expense') monthExpense += t.amount
  }
  return {
    total: inEnvelopes + unassigned,
    unassigned,
    inEnvelopes,
    savings,
    monthIncome,
    monthExpense,
    monthMargin: monthIncome - monthExpense,
    monthTargets: active.reduce((s, e) => s + e.monthly_target, 0),
  }
}

export interface MonthPoint {
  key: string
  income: Cents
  expense: Cents
}

export function monthlySeries(transactions: Transaction[], months = 6): MonthPoint[] {
  const keys = lastMonthKeys(months)
  const map = new Map(keys.map((k) => [k, { key: k, income: 0, expense: 0 }]))
  for (const t of transactions) {
    const p = map.get(monthKey(t.occurred_on))
    if (!p) continue
    if (t.type === 'income') p.income += t.amount
    if (t.type === 'expense') p.expense += t.amount
  }
  return keys.map((k) => map.get(k)!)
}

/** Gasto acumulado por sobre desde una fecha (las claves null = pagado desde Sin asignar). */
export function spentByEnvelope(transactions: Transaction[], fromISO?: string): Map<string | null, Cents> {
  const acc = new Map<string | null, Cents>()
  for (const t of transactions) {
    if (t.type !== 'expense' || (fromISO && t.occurred_on < fromISO)) continue
    acc.set(t.envelope_id, (acc.get(t.envelope_id) ?? 0) + t.amount)
  }
  return acc
}

export function spendingByKind(
  transactions: Transaction[],
  envelopesById: Map<string, Envelope>,
  fromISO = startOfMonthISO(),
): { kind: EnvelopeKind; amount: Cents }[] {
  const acc = new Map<EnvelopeKind, Cents>()
  for (const t of transactions) {
    if (t.type !== 'expense' || t.occurred_on < fromISO) continue
    const kind = (t.envelope_id && envelopesById.get(t.envelope_id)?.kind) || 'otros'
    acc.set(kind, (acc.get(kind) ?? 0) + t.amount)
  }
  return [...acc.entries()].map(([kind, amount]) => ({ kind, amount })).sort((a, b) => b.amount - a.amount)
}
