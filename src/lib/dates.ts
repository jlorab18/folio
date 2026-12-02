const LOCALE = 'es-ES'

/** Fecha local en formato ISO (YYYY-MM-DD), sin desfase por zona horaria. */
export function todayISO(): string {
  return toISODate(new Date())
}

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function startOfMonthISO(d = new Date()): string {
  return toISODate(new Date(d.getFullYear(), d.getMonth(), 1))
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

export function formatMonth(d = new Date()): string {
  return d.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })
}

export function formatMonthShort(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(LOCALE, { month: 'short' }).replace('.', '')
}

/** "Hoy", "Ayer" o "12 mar" */
export function formatDayLabel(iso: string): string {
  const today = todayISO()
  const y = new Date()
  y.setDate(y.getDate() - 1)
  if (iso === today) return 'Hoy'
  if (iso === toISODate(y)) return 'Ayer'
  const d = parseISODate(iso)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString(LOCALE, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

/** Últimos n meses (incluido el actual) como claves YYYY-MM, del más antiguo al más reciente. */
export function lastMonthKeys(n: number): string[] {
  const now = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1)
    return toISODate(d).slice(0, 7)
  })
}

/** Primer y último día (ISO) del mes "YYYY-MM". */
export function monthRange(key: string): { from: string; to: string } {
  const [y, m] = key.split('-').map(Number)
  return { from: toISODate(new Date(y, m - 1, 1)), to: toISODate(new Date(y, m, 0)) }
}

/** "2026-12" → "diciembre de 2026" */
export function formatMonthKey(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return formatMonth(new Date(y, m - 1, 1))
}

export function daysLeftInMonth(d = new Date()): number {
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return last - d.getDate() + 1
}
