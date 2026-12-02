import { supabase } from '@/lib/supabase'
import type { Cents, Envelope, EnvelopeKind, Transaction, TransactionType } from '@/types/domain'

/** Lanza un Error legible si Supabase devuelve error. */
function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

// ── Lecturas ──────────────────────────────────────────────────

export async function fetchEnvelopes(): Promise<Envelope[]> {
  return unwrap(
    await supabase.from('envelopes').select('*').order('sort_order').order('created_at'),
  )
}

export async function fetchBalances(): Promise<Map<string, Cents>> {
  const rows = unwrap(
    await supabase.from('envelope_balances').select('envelope_id, balance'),
  ) as { envelope_id: string; balance: number }[]
  return new Map(rows.map((r) => [r.envelope_id, Number(r.balance)]))
}

export async function fetchUnassigned(): Promise<Cents> {
  const rows = unwrap(await supabase.from('unassigned_balance').select('balance')) as { balance: number }[]
  return Number(rows[0]?.balance ?? 0)
}

/** Movimientos desde una fecha (incluida), del más reciente al más antiguo. */
export async function fetchTransactionsSince(fromISO: string): Promise<Transaction[]> {
  const rows = unwrap(
    await supabase
      .from('transactions')
      .select('*')
      .gte('occurred_on', fromISO)
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false }),
  ) as Transaction[]
  return rows.map((t) => ({ ...t, amount: Number(t.amount) }))
}

// ── Sobres ────────────────────────────────────────────────────

export interface EnvelopeInput {
  name: string
  kind: EnvelopeKind
  monthly_target: Cents
}

export async function createEnvelope(input: EnvelopeInput, sortOrder: number): Promise<Envelope> {
  return unwrap(
    await supabase
      .from('envelopes')
      .insert({ ...input, sort_order: sortOrder })
      .select()
      .single(),
  )
}

export async function createEnvelopes(inputs: (EnvelopeInput & { sort_order: number })[]) {
  unwrap(await supabase.from('envelopes').insert(inputs))
}

export async function updateEnvelope(id: string, patch: Partial<EnvelopeInput & { archived: boolean; sort_order: number }>) {
  unwrap(await supabase.from('envelopes').update(patch).eq('id', id))
}

/** Solo se puede borrar un sobre sin movimientos; si no, se archiva. */
export async function deleteEnvelope(id: string) {
  unwrap(await supabase.from('envelopes').delete().eq('id', id))
}

// ── Movimientos ───────────────────────────────────────────────

export interface TransactionInput {
  type: TransactionType
  amount: Cents
  envelope_id?: string | null
  to_envelope_id?: string | null
  description?: string | null
  occurred_on: string
}

export async function createTransactions(inputs: TransactionInput[]) {
  if (inputs.length === 0) return
  // Una sola sentencia INSERT: se aplica todo o nada.
  unwrap(await supabase.from('transactions').insert(inputs))
}

export async function updateTransaction(id: string, patch: Partial<TransactionInput>) {
  unwrap(await supabase.from('transactions').update(patch).eq('id', id))
}

export async function deleteTransaction(id: string) {
  unwrap(await supabase.from('transactions').delete().eq('id', id))
}

/**
 * Sustituye los repartos de un mes por otros nuevos.
 * Primero inserta los nuevos y después borra los antiguos; si el borrado
 * falla, elimina lo insertado para no duplicar dinero.
 */
export async function replaceAllocations(oldIds: string[], rows: TransactionInput[]) {
  let newIds: string[] = []
  if (rows.length > 0) {
    const inserted = unwrap(await supabase.from('transactions').insert(rows).select('id')) as { id: string }[]
    newIds = inserted.map((r) => r.id)
  }
  if (oldIds.length === 0) return
  const { error } = await supabase.from('transactions').delete().in('id', oldIds)
  if (error) {
    if (newIds.length > 0) await supabase.from('transactions').delete().in('id', newIds)
    throw new Error(error.message)
  }
}

/** Borra todos los movimientos entre dos fechas (incluidas). */
export async function deleteTransactionsBetween(fromISO: string, toISO: string) {
  unwrap(await supabase.from('transactions').delete().gte('occurred_on', fromISO).lte('occurred_on', toISO))
}
