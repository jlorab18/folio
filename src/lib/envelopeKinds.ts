import type { EnvelopeKind } from '@/types/domain'

interface KindMeta {
  label: string
  /** Variable CSS del color (para estilos inline y gráficos) */
  color: string
  /** Clase de fondo de Tailwind */
  bg: string
}

export const KIND_META: Record<EnvelopeKind, KindMeta> = {
  ahorro: { label: 'Ahorro', color: 'var(--folio-ahorro)', bg: 'bg-ahorro' },
  fijos: { label: 'Gastos fijos', color: 'var(--folio-fijos)', bg: 'bg-fijos' },
  alimentacion: { label: 'Alimentación', color: 'var(--folio-alimentacion)', bg: 'bg-alimentacion' },
  ocio: { label: 'Ocio', color: 'var(--folio-ocio)', bg: 'bg-ocio' },
  compras: { label: 'Compras', color: 'var(--folio-compras)', bg: 'bg-compras' },
  otros: { label: 'Otros', color: 'var(--folio-otros)', bg: 'bg-otros' },
}
