/** Importes siempre en céntimos (enteros). */
export type Cents = number

export const ENVELOPE_KINDS = ['ahorro', 'fijos', 'alimentacion', 'ocio', 'compras', 'otros'] as const
export type EnvelopeKind = (typeof ENVELOPE_KINDS)[number]

export const TRANSACTION_TYPES = ['income', 'allocation', 'expense', 'transfer'] as const
export type TransactionType = (typeof TRANSACTION_TYPES)[number]

export interface Envelope {
  id: string
  user_id: string
  name: string
  kind: EnvelopeKind
  monthly_target: Cents
  sort_order: number
  archived: boolean
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: TransactionType
  amount: Cents
  envelope_id: string | null
  to_envelope_id: string | null
  description: string | null
  occurred_on: string
  created_at: string
}

/** Sobre con su saldo y el gasto del mes en curso ya calculados. */
export interface EnvelopeWithStats extends Envelope {
  balance: Cents
  spentThisMonth: Cents
}
