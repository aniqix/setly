import type { CSSProperties, MouseEvent } from 'react'

/** Segmented control. The selection is one thumb that slides between the options (.seg::before). */
export function Seg<V extends string>({ label, value, options, onChange }: {
  label: string
  value: V
  options: readonly { value: V; label: string; lang?: string }[]
  onChange: (value: V, e: MouseEvent<HTMLButtonElement>) => void
}) {
  const i = options.findIndex((o) => o.value === value)
  return (
    <div className="seg" role="group" aria-label={label} style={{ '--i': i, '--n': options.length } as CSSProperties}>
      {options.map((o) => (
        <button key={o.value} type="button" lang={o.lang} aria-pressed={o.value === value} onClick={(e) => onChange(o.value, e)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
