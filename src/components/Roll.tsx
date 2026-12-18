import { useState } from 'react'

/** A number that rolls up or down to its new value when it changes, like an odometer. */
export function Roll({ value }: { value: number }) {
  const [seen, setSeen] = useState({ value, dir: '' })
  if (seen.value !== value) setSeen({ value, dir: value > seen.value ? 'up' : 'down' })
  return <span key={value} className="roll" data-dir={seen.dir || undefined}>{value}</span>
}
