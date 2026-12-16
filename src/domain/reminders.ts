import type { AppData, Settings } from './types'
import { dayKey, localKey } from './dates'
import { plannedItems, templateFor } from './plan'
import { progressOf } from './scoring'
import { translate, type Vars } from '../i18n'

export const DEFAULT_REMINDER_TIME = '18:00'
/** How long after the set time a missed reminder may still fire (app was closed or asleep). */
export const CATCH_UP_MINUTES = 30

export const isValidTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s)

export function normalizeTimes(list: string[]): string[] {
  return [...new Set(list.filter(isValidTime))].sort()
}

/** Reminder times for each weekday, Sunday first. Always 7 sorted lists. */
export function reminderTimes(settings: Settings): string[][] {
  return Array.from({ length: 7 }, (_, i) => normalizeTimes(settings.reminders?.times?.[i] ?? []))
}

export function setTimesFor(settings: Settings, dow: number, times: string[]): Settings {
  const all = reminderTimes(settings)
  all[dow] = normalizeTimes(times)
  return { ...settings, reminders: { times: all } }
}

function at(day: Date, time: string): Date {
  const [h, m] = time.split(':').map(Number)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m)
}

/** A reminder is only useful when that app day has a workout that is not already finished. */
function pending(data: AppData, appDay: string) {
  const p = progressOf(plannedItems(data, appDay), data.logs[appDay])
  return p.total > 0 && p.done < p.total ? p : null
}

/** Notification text for a day, or null when there is nothing left to do (rest or finished). */
export function describeReminder(data: AppData, appDay: string): { title: string; body: string; workout: string } | null {
  const p = pending(data, appDay)
  if (!p) return null
  const t = (k: string, v?: Vars) => translate(data.settings.lang, k, v)
  const workout = templateFor(data, appDay)?.name ?? t('Workout')
  const left = p.total - p.done
  const ex = plannedItems(data, appDay).length
  return {
    workout,
    title: t('Time for your {workout} workout', { workout }),
    body: t('{ex} {exWord}, {left} {setWord} to go. Tap to start.', {
      ex, exWord: t(ex === 1 ? 'exercise' : 'exercises'), left, setWord: t(left === 1 ? 'set' : 'sets'),
    }),
  }
}

export interface Reminder {
  /** Stable id: calendar date and time, e.g. 2026-01-05:18:00 */
  key: string
  at: Date
  time: string
  /** App day (4 AM rollover) the workout belongs to. */
  appDay: string
  workout: string
}

/** Future reminders, for display now and for scheduling native alarms later. */
export function upcomingReminders(data: AppData, from: Date, days = 14): Reminder[] {
  const times = reminderTimes(data.settings)
  const out: Reminder[] = []
  for (let i = 0; i < days; i++) {
    const cal = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)
    for (const time of times[cal.getDay()]) {
      const when = at(cal, time)
      if (when <= from) continue
      const appDay = dayKey(when)
      if (!pending(data, appDay)) continue
      out.push({ key: `${localKey(cal)}:${time}`, at: when, time, appDay, workout: templateFor(data, appDay)?.name ?? 'Workout' })
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime())
}

export interface DueResult {
  /** At most one reminder to show now: the latest one that is due. */
  fire: (Reminder & { title: string; body: string }) | null
  /** Every reminder that was due, shown or not, so none is considered twice. */
  seen: string[]
}

export function dueReminders(data: AppData, now: Date, fired: ReadonlySet<string>, catchUpMin = CATCH_UP_MINUTES): DueResult {
  const times = reminderTimes(data.settings)
  const earliest = now.getTime() - catchUpMin * 60_000
  const seen: string[] = []
  let latest: DueResult['fire'] = null

  for (const back of [1, 0]) {
    const cal = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)
    for (const time of times[cal.getDay()]) {
      const when = at(cal, time)
      if (when.getTime() > now.getTime() || when.getTime() <= earliest) continue
      const key = `${localKey(cal)}:${time}`
      if (fired.has(key)) continue
      seen.push(key)
      const appDay = dayKey(when)
      const text = describeReminder(data, appDay)
      if (!text) continue
      if (!latest || when > latest.at) latest = { key, at: when, time, appDay, ...text }
    }
  }
  return { fire: latest, seen }
}
