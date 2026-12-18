import type { AppData, DayLog, PlannedItem } from './types'
import { addDays, daysBetween } from './dates'
import { plannedItems } from './plan'

export const POINTS_PER_SET = 10
export const COMPLETE_BONUS = 50
export const MISS_PENALTY = 20
/** Fraction of planned sets needed to keep the streak alive. */
export const STREAK_THRESHOLD = 0.5
export const MULTIPLIER_STEP = 0.1
export const MULTIPLIER_MAX_STREAK = 10

export interface Progress {
  done: number
  total: number
  /** 0..1 */
  ratio: number
}

export function progressOf(items: PlannedItem[], log: DayLog | undefined): Progress {
  let done = 0
  let total = 0
  for (const item of items) {
    total += item.sets.length
    const flags = log?.done[item.exerciseId] ?? []
    for (let i = 0; i < item.sets.length; i++) if (flags[i]) done++
  }
  return { done, total, ratio: total === 0 ? 0 : done / total }
}

export interface DayResult {
  date: string
  hasPlan: boolean
  progress: Progress
  /** Reached the streak threshold. */
  counted: boolean
  earned: number
  penalty: number
  streakAfter: number
  totalAfter: number
}

export interface Stats {
  total: number
  streak: number
  best: number
  days: DayResult[]
  today: DayResult | null
}

/** Whole percent, rounded down so 199 of 200 sets never shows as 100%. */
export const percent = (ratio: number) => Math.floor(ratio * 100 + 1e-9)

export const multiplierFor =(streak: number) =>
  1 + Math.min(streak, MULTIPLIER_MAX_STREAK) * MULTIPLIER_STEP

/**
 * Everything is derived from the logs, so editing a past day simply
 * recomputes the whole history. Today never takes a penalty.
 */
export function computeStats(data: AppData, today: string): Stats {
  const days: DayResult[] = []
  let total = 0
  let streak = 0
  let best = 0
  const span = daysBetween(data.startedOn, today)

  for (let i = 0; i <= span; i++) {
    const date = addDays(data.startedOn, i)
    const isToday = date === today
    const items = plannedItems(data, date)
    const progress = progressOf(items, data.logs[date])
    const hasPlan = progress.total > 0
    const counted = hasPlan && progress.ratio >= STREAK_THRESHOLD

    let earned = 0
    let penalty = 0
    if (hasPlan) {
      const raw = progress.done * POINTS_PER_SET + (progress.ratio === 1 ? COMPLETE_BONUS : 0)
      earned = Math.round(raw * multiplierFor(streak))
      if (counted) streak += 1
      else if (!isToday) {
        streak = 0
        penalty = MISS_PENALTY
      }
    }
    total = Math.max(0, total + earned - penalty)
    best = Math.max(best, streak)
    days.push({ date, hasPlan, progress, counted, earned, penalty, streakAfter: streak, totalAfter: total })
  }

  return { total, streak, best, days, today: days[days.length - 1] ?? null }
}
