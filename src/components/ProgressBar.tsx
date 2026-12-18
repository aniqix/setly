import { percent } from '../domain/scoring'

export function ProgressBar({ ratio, label }: { ratio: number; label: string }) {
  const pct = percent(ratio)
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}
