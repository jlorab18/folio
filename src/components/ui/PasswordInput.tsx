import { forwardRef, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Campo de contraseña con botón para mostrar/ocultar lo escrito. */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(
  function PasswordInput({ className, ...props }, ref) {
    const [visible, setVisible] = useState(false)
    return (
      <div className="flex h-11 border border-border bg-surface transition-colors hover:border-muted focus-within:border-ink">
        <input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={cn('w-full min-w-0 bg-transparent px-3 text-[15px] outline-none', className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          className="grid w-11 shrink-0 place-items-center border-l border-border text-muted transition-colors hover:text-ink"
        >
          {visible ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
        </button>
      </div>
    )
  },
)
