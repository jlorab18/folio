import { useState, type FormEvent } from 'react'
import { Archive, ArchiveRestore, Trash2 } from 'lucide-react'
import { Button, Eyebrow, Field, Input, MoneyInput, Sheet } from '@/components/ui'
import * as api from '@/data/api'
import { useFolio } from '@/data/FolioDataProvider'
import { cn } from '@/lib/cn'
import { KIND_META } from '@/lib/envelopeKinds'
import { centsToInput, parseMoney } from '@/lib/money'
import { ENVELOPE_KINDS, type Envelope, type EnvelopeKind } from '@/types/domain'

interface Props {
  open: boolean
  envelope?: Envelope
  onClose: () => void
}

export function EnvelopeFormSheet({ open, envelope, onClose }: Props) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={envelope ? 'Editar sobre' : 'Nuevo sobre'}
      title={envelope?.name ?? 'Crear sobre'}
    >
      <EnvelopeForm envelope={envelope} onDone={onClose} />
    </Sheet>
  )
}

function EnvelopeForm({ envelope, onDone }: { envelope?: Envelope; onDone: () => void }) {
  const { envelopes, envelopesById, mutate } = useFolio()
  const [name, setName] = useState(envelope?.name ?? '')
  const [kind, setKind] = useState<EnvelopeKind>(envelope?.kind ?? 'alimentacion')
  const [target, setTarget] = useState(envelope ? centsToInput(envelope.monthly_target) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const balance = envelope ? (envelopes.find((e) => e.id === envelope.id)?.balance ?? 0) : 0

  async function run(fn: () => Promise<unknown>) {
    setBusy(true)
    const err = await mutate(fn)
    setBusy(false)
    if (err) setError(err)
    else onDone()
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('Ponle un nombre al sobre.')
    const monthly = target.trim() ? parseMoney(target) : 0
    if (monthly === null) return setError('El objetivo mensual no es un importe válido.')
    const input = { name: trimmed, kind, monthly_target: monthly }
    void run(() =>
      envelope
        ? api.updateEnvelope(envelope.id, input)
        : api.createEnvelope(input, Math.max(-1, ...[...envelopesById.values()].map((x) => x.sort_order)) + 1),
    )
  }

  async function onDelete() {
    if (!envelope || !confirm(`¿Eliminar el sobre «${envelope.name}»?`)) return
    setBusy(true)
    const err = await mutate(() => api.deleteEnvelope(envelope.id))
    setBusy(false)
    if (!err) return onDone()
    // Restricción de clave foránea: tiene movimientos
    setError('Este sobre tiene movimientos y no se puede eliminar. Puedes archivarlo para ocultarlo.')
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7">
      <Field label="Nombre">
        {(id) => (
          <Input
            id={id}
            data-autofocus
            value={name}
            maxLength={60}
            placeholder="Supermercado"
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>

      <div className="flex flex-col gap-2">
        <Eyebrow>Categoría</Eyebrow>
        <div role="radiogroup" aria-label="Categoría" className="grid grid-cols-3 border-t border-l border-border">
          {ENVELOPE_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                'flex flex-col items-start gap-3 border-r border-b border-border p-3 text-left text-[13px] transition-colors',
                kind === k ? 'bg-ink text-bg' : 'bg-surface hover:bg-bg',
              )}
            >
              <span className={cn('block h-4 w-full', KIND_META[k].bg)} aria-hidden />
              {KIND_META[k].label}
            </button>
          ))}
        </div>
      </div>

      <Field label="Objetivo mensual" hint="Cuánto quieres reservar cada mes. Opcional.">
        {(id) => <MoneyInput id={id} value={target} onChange={setTarget} />}
      </Field>

      {error && <p className="text-sm text-negative">{error}</p>}

      <div className="flex flex-col gap-3 border-t border-border pt-5">
        <Button type="submit" size="lg" block disabled={busy}>
          {busy ? 'Guardando…' : envelope ? 'Guardar cambios' : 'Crear sobre'}
        </Button>
        {envelope && (
          <div className="flex gap-3">
            <Button
              variant="ghost"
              block
              disabled={busy || (!envelope.archived && balance !== 0)}
              title={!envelope.archived && balance !== 0 ? 'Vacía el sobre antes de archivarlo' : undefined}
              onClick={() => run(() => api.updateEnvelope(envelope.id, { archived: !envelope.archived }))}
            >
              {envelope.archived ? <ArchiveRestore size={16} strokeWidth={1.5} /> : <Archive size={16} strokeWidth={1.5} />}
              {envelope.archived ? 'Restaurar' : 'Archivar'}
            </Button>
            <Button variant="danger" block disabled={busy} onClick={onDelete}>
              <Trash2 size={16} strokeWidth={1.5} />
              Eliminar
            </Button>
          </div>
        )}
        {envelope && !envelope.archived && balance !== 0 && (
          <p className="text-[13px] text-muted">Para archivar el sobre, primero mueve su saldo a otro sobre.</p>
        )}
      </div>
    </form>
  )
}
