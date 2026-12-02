import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toISODate } from '@/lib/dates'
import type { Cents, Envelope, EnvelopeWithStats, Transaction } from '@/types/domain'
import * as api from './api'
import { summarize, withStats, type Summary } from './selectors'

/** Ventana de historial que se mantiene en memoria (análisis y movimientos recientes). */
const HISTORY_MONTHS = 12

interface FolioData {
  status: 'loading' | 'ready' | 'error'
  error: string | null
  envelopes: EnvelopeWithStats[]
  /** Solo sobres no archivados, en orden */
  activeEnvelopes: EnvelopeWithStats[]
  envelopesById: Map<string, Envelope>
  transactions: Transaction[]
  unassigned: Cents
  summary: Summary
  refresh: () => Promise<void>
  /** Ejecuta una mutación y refresca el estado. Devuelve el error, si lo hay. */
  mutate: (fn: () => Promise<unknown>) => Promise<string | null>
}

const Ctx = createContext<FolioData | null>(null)

function historyStart(): string {
  const d = new Date()
  return toISODate(new Date(d.getFullYear(), d.getMonth() - (HISTORY_MONTHS - 1), 1))
}

export function FolioDataProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<FolioData['status']>('loading')
  const [error, setError] = useState<string | null>(null)
  const [envelopes, setEnvelopes] = useState<Envelope[]>([])
  const [balances, setBalances] = useState<Map<string, Cents>>(new Map())
  const [unassigned, setUnassigned] = useState<Cents>(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])

  const refresh = useCallback(async () => {
    try {
      const [env, bal, un, tx] = await Promise.all([
        api.fetchEnvelopes(),
        api.fetchBalances(),
        api.fetchUnassigned(),
        api.fetchTransactionsSince(historyStart()),
      ])
      setEnvelopes(env)
      setBalances(bal)
      setUnassigned(un)
      setTransactions(tx)
      setError(null)
      setStatus('ready')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const mutate = useCallback(
    async (fn: () => Promise<unknown>) => {
      try {
        await fn()
        await refresh()
        return null
      } catch (e) {
        return e instanceof Error ? e.message : 'No se pudo guardar'
      }
    },
    [refresh],
  )

  const value = useMemo<FolioData>(() => {
    const stats = withStats(envelopes, balances, transactions)
    return {
      status,
      error,
      envelopes: stats,
      activeEnvelopes: stats.filter((e) => !e.archived),
      envelopesById: new Map(envelopes.map((e) => [e.id, e])),
      transactions,
      unassigned,
      summary: summarize(stats, unassigned, transactions),
      refresh,
      mutate,
    }
  }, [status, error, envelopes, balances, transactions, unassigned, refresh, mutate])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useFolio(): FolioData {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useFolio debe usarse dentro de FolioDataProvider')
  return ctx
}
