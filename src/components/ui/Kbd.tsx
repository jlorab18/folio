/** Tecla de teclado, para explicar atajos. */
export function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-grid h-6 min-w-6 place-items-center border border-border bg-surface px-1.5 font-mono text-[12px] text-ink">
      {children}
    </kbd>
  )
}
