import type { TransactionType } from '@/types/domain'

export const TYPE_LABEL: Record<TransactionType, string> = {
  income: 'Ingreso',
  allocation: 'Reparto',
  expense: 'Gasto',
  transfer: 'Movimiento entre sobres',
}
