import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { currencySymbol } from '@/lib/money'

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'size'> {
  value: string
  onChange: (value: string) => void
  size?: 'md' | 'xl'
}

/** Entrada de importe en texto libre (admite coma decimal). Se interpreta con parseMoney. */
export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput(
  { value, onChange, size = 'md', className, ...props },
  ref,
) {
  return (
    <div
      className={cn(
        'flex bg-surface border border-border transition-colors hover:border-muted focus-within:border-ink',
        size === 'xl' ? 'items-baseline px-4 py-4' : 'h-11 items-center px-3',
        className,
      )}
    >
      <input
        ref={ref}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
        className={cn(
          'num w-full min-w-0 bg-transparent outline-none placeholder:text-border',
          size === 'xl' ? 'text-5xl font-medium' : 'text-[15px]',
        )}
        {...props}
      />
      <span className={cn('num pl-2 text-muted', size === 'xl' ? 'text-2xl' : 'text-[15px]')}>{currencySymbol()}</span>
    </div>
  )
})
