import type { CSSProperties } from 'react'

const PIECES = 14

/** Confetti that bursts once from the middle of its parent (which must be position: relative). Mount it to play. */
export function Burst() {
  return (
    <span className="burst" aria-hidden>
      {Array.from({ length: PIECES }, (_, i) => (
        <i key={i} style={{ '--a': `${(360 / PIECES) * i}deg`, '--d': `${56 + (i % 3) * 16}px` } as CSSProperties} />
      ))}
    </span>
  )
}
