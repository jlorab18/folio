import type { Cents } from '@/types/domain'

const LOCALE = 'es-ES'
const MASK = '••••'

export const CURRENCIES = [
  { code: 'EUR', label: 'Euro' },
  { code: 'USD', label: 'Dólar estadounidense' },
  { code: 'GBP', label: 'Libra esterlina' },
  { code: 'CHF', label: 'Franco suizo' },
  { code: 'MXN', label: 'Peso mexicano' },
  { code: 'ARS', label: 'Peso argentino' },
  { code: 'COP', label: 'Peso colombiano' },
  { code: 'CLP', label: 'Peso chileno' },
] as const
export type CurrencyCode = (typeof CURRENCIES)[number]['code']
export const DEFAULT_CURRENCY: CurrencyCode = 'EUR'

/*
 * Configuración de formato a nivel de módulo. La fija PreferencesProvider,
 * que vuelve a montar la interfaz cuando cambia para que todo se repinte.
 */
let currency: CurrencyCode = DEFAULT_CURRENCY
let hidden = false
let formatter: Intl.NumberFormat
let compactFormatter: Intl.NumberFormat
let symbol: string

function build() {
  formatter = new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: 'always',
  })
  compactFormatter = new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
    useGrouping: 'always',
  })
  symbol = formatter.formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency
}
build()

export function configureMoney(options: { currency: CurrencyCode; hidden: boolean }) {
  hidden = options.hidden
  if (options.currency !== currency) {
    currency = options.currency
    build()
  }
}

const plainFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
})

export function currencySymbol(): string {
  return symbol
}

/** 123456 → "1.234,56 €" */
export function formatMoney(cents: Cents): string {
  return hidden ? `${MASK} ${symbol}` : formatter.format(cents / 100)
}

/** 123456 → "1.235 €" */
export function formatMoneyCompact(cents: Cents): string {
  return hidden ? `${MASK} ${symbol}` : compactFormatter.format(cents / 100)
}

/** Separa parte entera y decimal para composiciones tipográficas. */
export function splitMoney(cents: Cents): { sign: string; whole: string; decimals: string } {
  if (hidden) return { sign: '', whole: MASK, decimals: '••' }
  const [whole, decimals] = plainFormatter.format(Math.abs(cents) / 100).split(',')
  return { sign: cents < 0 ? '−' : '', whole, decimals }
}

/**
 * Convierte texto introducido por el usuario a céntimos.
 * Acepta "12", "12,5", "12.50", "1.234,56". Devuelve null si no es válido.
 */
export function parseMoney(input: string): Cents | null {
  let s = input.trim().replace(/\s|€/g, '')
  if (!s) return null
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  if (lastComma > -1 && lastDot > -1) {
    // El separador que aparece último es el decimal
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (lastComma > -1) {
    s = s.replace(',', '.')
  } else if (lastDot > -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '') // "1.234" → miles
  }
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null
  return Math.round(Number(s) * 100)
}

/** Céntimos → texto editable ("1234,5") para rellenar inputs. */
export function centsToInput(cents: Cents): string {
  if (!cents) return ''
  return (cents / 100).toFixed(2).replace('.', ',').replace(/,00$/, '')
}
