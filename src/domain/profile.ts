import type { Gender, Profile } from './types'

export const PROFILE_LIMITS = { age: [10, 100], heightCm: [100, 250], weightKg: [25, 400], notes: 300 } as const

export const GENDERS: { value: Gender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'other', label: 'Other' },
]

const inRange = (n: number | undefined, [lo, hi]: readonly [number, number]) =>
  typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi ? n : undefined

/** Drops anything out of range or malformed, so junk never reaches a prompt. */
export function cleanProfile(p: Profile | undefined): Profile {
  if (!p) return {}
  const notes = (p.notes ?? '').replace(/[\r\n`]+/g, ' ').trim().slice(0, PROFILE_LIMITS.notes)
  return {
    age: inRange(p.age, PROFILE_LIMITS.age) && Math.round(p.age as number),
    gender: GENDERS.some((g) => g.value === p.gender) ? p.gender : undefined,
    heightCm: inRange(p.heightCm, PROFILE_LIMITS.heightCm) && Math.round(p.heightCm as number),
    weightKg: inRange(p.weightKg, PROFILE_LIMITS.weightKg) && Math.round((p.weightKg as number) * 10) / 10,
    notes: notes || undefined,
  }
}

/** Human-readable lines, exactly what gets added to the prompt. */
export function profileLines(p: Profile | undefined): string[] {
  const c = cleanProfile(p)
  const lines: string[] = []
  if (c.age) lines.push(`Age: ${c.age}`)
  if (c.gender) lines.push(`Gender: ${c.gender}`)
  if (c.heightCm) lines.push(`Height: ${c.heightCm} cm`)
  if (c.weightKg) lines.push(`Weight: ${c.weightKg} kg`)
  if (c.notes) lines.push(`Injuries, limits or other notes: ${c.notes}`)
  return lines
}

export const hasProfileData = (p: Profile | undefined) => profileLines(p).length > 0
