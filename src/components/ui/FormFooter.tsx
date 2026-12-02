import { Button } from './Button'

export interface FormMessage {
  ok: boolean
  text: string
}

/** Botón de envío + mensaje de estado en línea para formularios de ajustes. */
export function FormFooter({
  busy,
  disabled,
  label,
  message,
}: {
  busy: boolean
  disabled?: boolean
  label: string
  message: FormMessage | null
}) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button type="submit" disabled={busy || disabled}>
        {busy ? 'Guardando…' : label}
      </Button>
      {message && (
        <p role="status" className={`text-sm ${message.ok ? 'text-positive' : 'text-negative'}`}>
          {message.text}
        </p>
      )}
    </div>
  )
}
