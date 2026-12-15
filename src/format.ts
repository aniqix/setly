import type { Exercise, Settings } from './domain/types'

export function fmtTarget(type: Exercise['type'], n: number): string {
  if (type !== 'timed') return String(n)
  const m = Math.floor(n / 60)
  const s = n % 60
  if (m === 0) return `${s}s`
  return s === 0 ? `${m}m` : `${m}:${String(s).padStart(2, '0')}`
}

export function fmtWeight(kg: number, unit: Settings['unit']): string {
  return unit === 'kg' ? `${+kg.toFixed(1)} kg` : `${+(kg * 2.20462).toFixed(1)} lb`
}

export const GROUP_LABEL = { upper: 'Upper body', lower: 'Lower body', core: 'Core', other: 'Other' } as const
export const TYPE_LABEL = { reps: 'Reps', timed: 'Timed', weighted: 'Weighted' } as const
