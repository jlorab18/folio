import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AllocateSheet } from '@/features/envelopes/AllocateSheet'
import { EnvelopeFormSheet } from '@/features/envelopes/EnvelopeFormSheet'
import { MonthAdjustSheet } from '@/features/envelopes/MonthAdjustSheet'
import { EntrySheet, type EntryPreset } from '@/features/transactions/EntrySheet'
import type { Envelope, Transaction } from '@/types/domain'

/**
 * Acciones globales de folio. Cualquier vista puede abrir el registro rápido,
 * el reparto o la edición de un sobre sin conocer cómo se implementan.
 */
interface Actions {
  /** Abre el registro de un movimiento nuevo con valores sugeridos */
  newEntry: (preset?: EntryPreset) => void
  /** Abre un movimiento existente para editarlo */
  editEntry: (tx: Transaction) => void
  allocate: () => void
  /** Restablecer o editar el reparto de un mes, o vaciarlo */
  adjustMonth: () => void
  /** Sin argumento crea un sobre nuevo */
  editEnvelope: (envelope?: Envelope) => void
}

type Open =
  | { sheet: 'none' }
  | { sheet: 'entry'; preset?: EntryPreset; tx?: Transaction }
  | { sheet: 'allocate' }
  | { sheet: 'adjust' }
  | { sheet: 'envelope'; envelope?: Envelope }

const Ctx = createContext<Actions | null>(null)

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

export function ActionsProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open>({ sheet: 'none' })
  const close = useCallback(() => setOpen({ sheet: 'none' }), [])

  const actions = useMemo<Actions>(
    () => ({
      newEntry: (preset) => setOpen({ sheet: 'entry', preset }),
      editEntry: (tx) => setOpen({ sheet: 'entry', tx }),
      allocate: () => setOpen({ sheet: 'allocate' }),
      adjustMonth: () => setOpen({ sheet: 'adjust' }),
      editEnvelope: (envelope) => setOpen({ sheet: 'envelope', envelope }),
    }),
    [],
  )

  // Atajos: G gasto · I ingreso · R repartir
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open.sheet !== 'none' || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
      const key = e.key.toLowerCase()
      if (key === 'g') actions.newEntry({ type: 'expense' })
      else if (key === 'i') actions.newEntry({ type: 'income' })
      else if (key === 'r') actions.allocate()
      else return
      e.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open.sheet, actions])

  return (
    <Ctx.Provider value={actions}>
      {children}
      <EntrySheet
        open={open.sheet === 'entry'}
        preset={open.sheet === 'entry' ? open.preset : undefined}
        transaction={open.sheet === 'entry' ? open.tx : undefined}
        onClose={close}
        onIncomeSaved={() => setOpen({ sheet: 'allocate' })}
      />
      <AllocateSheet open={open.sheet === 'allocate'} onClose={close} />
      <MonthAdjustSheet open={open.sheet === 'adjust'} onClose={close} />
      <EnvelopeFormSheet
        open={open.sheet === 'envelope'}
        envelope={open.sheet === 'envelope' ? open.envelope : undefined}
        onClose={close}
      />
    </Ctx.Provider>
  )
}

export function useActions(): Actions {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useActions debe usarse dentro de ActionsProvider')
  return ctx
}
