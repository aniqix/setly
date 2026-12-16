/** A day ends at 4 AM local time, so late workouts count for the previous day. */
export const ROLLOVER_HOUR = 4
export const EDIT_WINDOW_DAYS = 7

const pad = (n: number) => String(n).padStart(2, '0')

function fmt(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Calendar date of a local Date as YYYY-MM-DD (no 4 AM rollover). */
export const localKey = fmt

function parse(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12) // noon avoids DST edge cases
}

export function dayKey(now: Date = new Date()): string {
  return fmt(new Date(now.getTime() - ROLLOVER_HOUR * 3_600_000))
}

export function addDays(key: string, n: number): string {
  const d = parse(key)
  d.setDate(d.getDate() + n)
  return fmt(d)
}

/** 0 = Sunday ... 6 = Saturday */
export function dowOf(key: string): number {
  return parse(key).getDay()
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000)
}

export function canEditDay(date: string, today: string): boolean {
  const diff = daysBetween(date, today)
  return diff >= 0 && diff <= EDIT_WINDOW_DAYS
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const weekdayName = (dow: number) => WEEKDAYS[dow]

export function describeDay(date: string, today: string): string {
  const diff = daysBetween(date, today)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return WEEKDAYS[dowOf(date)]
}

export function shortDate(date: string, locale?: string): string {
  return parse(date).toLocaleDateString(locale, { month: 'short', day: 'numeric' })
}
