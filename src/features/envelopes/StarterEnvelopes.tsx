import { useState } from 'react'
import { Button, Swatch } from '@/components/ui'
import { useActions } from '@/app/ActionsProvider'
import * as api from '@/data/api'
import { useFolio } from '@/data/FolioDataProvider'
import type { EnvelopeKind } from '@/types/domain'

const STARTER: { name: string; kind: EnvelopeKind }[] = [
  { name: 'Vivienda y facturas', kind: 'fijos' },
  { name: 'Supermercado', kind: 'alimentacion' },
  { name: 'Ocio', kind: 'ocio' },
  { name: 'Compras', kind: 'compras' },
  { name: 'Ahorro', kind: 'ahorro' },
]

/** Primer paso: crear un juego de sobres de partida con un solo clic. */
export function StarterEnvelopes() {
  const { mutate } = useFolio()
  const { editEnvelope } = useActions()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function createAll() {
    setBusy(true)
    const err = await mutate(() =>
      api.createEnvelopes(STARTER.map((s, i) => ({ ...s, monthly_target: 0, sort_order: i }))),
    )
    setBusy(false)
    setError(err)
  }

  return (
    <section className="border-y border-ink py-10">
      <p className="eyebrow mb-3">Primer paso</p>
      <h2 className="max-w-xl text-2xl font-medium tracking-tight sm:text-3xl">
        Crea tus sobres. Cada uno es un propósito para tu dinero.
      </h2>
      <ul className="mt-8 grid grid-cols-1 border-t border-border sm:grid-cols-5">
        {STARTER.map((s) => (
          <li key={s.name} className="flex items-center gap-2.5 border-b border-border py-3 text-sm sm:border-r sm:px-3 sm:first:pl-0">
            <Swatch kind={s.kind} />
            {s.name}
          </li>
        ))}
      </ul>
      {error && <p className="mt-4 text-sm text-negative">{error}</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button size="lg" onClick={createAll} disabled={busy}>
          {busy ? 'Creando…' : 'Usar estos sobres'}
        </Button>
        <Button size="lg" variant="secondary" onClick={() => editEnvelope()}>
          Crear el mío
        </Button>
      </div>
    </section>
  )
}
