import { describe, expect, it } from 'vitest'
import { createStarterData } from './seed'
import { computeStats, percent, progressOf } from './scoring'
import { addDays, canEditDay, dayKey } from './dates'
import { freezePast, plannedItems } from './plan'
import type { AppData } from './types'

// 2026-01-05 is a Monday (Upper = 7 sets: 2+2+1+1+1)
const MON = '2026-01-05'

function fresh(startedOn: string): AppData {
  const d = createStarterData()
  d.startedOn = startedOn
  return d
}

function complete(d: AppData, date: string, fraction = 1) {
  const planned = plannedItems(d, date)
  const done: Record<string, boolean[]> = {}
  let budget = Math.round(planned.reduce((n, p) => n + p.sets.length, 0) * fraction)
  for (const p of planned) {
    done[p.exerciseId] = p.sets.map(() => budget-- > 0)
  }
  d.logs[date] = { planned, done }
}

describe('dates', () => {
  it('rolls the day over at 4 AM', () => {
    expect(dayKey(new Date(2026, 0, 5, 3, 59))).toBe('2026-01-04')
    expect(dayKey(new Date(2026, 0, 5, 4, 0))).toBe('2026-01-05')
  })
  it('allows editing only the last 7 days, never the future', () => {
    expect(canEditDay('2026-01-05', '2026-01-12')).toBe(true)
    expect(canEditDay('2026-01-04', '2026-01-12')).toBe(false)
    expect(canEditDay('2026-01-13', '2026-01-12')).toBe(false)
  })
})

describe('scoring', () => {
  it('scores a fully completed day with the bonus', () => {
    const d = fresh(MON)
    complete(d, MON)
    const s = computeStats(d, MON)
    expect(s.today?.progress).toMatchObject({ done: 7, total: 7, ratio: 1 })
    expect(s.total).toBe(7 * 10 + 50)
    expect(s.streak).toBe(1)
  })

  it('does not penalise today or rest days', () => {
    const d = fresh('2026-01-04') // Sunday = rest
    expect(computeStats(d, '2026-01-04').total).toBe(0)
    const s = computeStats(d, MON)
    expect(s.total).toBe(0)
    expect(s.streak).toBe(0)
  })

  it('keeps the streak at 50% and applies the multiplier next day', () => {
    const d = fresh(MON)
    complete(d, MON, 0.5) // 4/7 sets -> counted
    complete(d, addDays(MON, 1)) // Lower, 4 sets, full
    const s = computeStats(d, addDays(MON, 1))
    expect(s.days[0].counted).toBe(true)
    expect(s.days[0].earned).toBe(40)
    expect(s.days[1].earned).toBe(Math.round((40 + 50) * 1.1))
    expect(s.streak).toBe(2)
  })

  it('resets the streak and penalises a missed past day, never below zero', () => {
    const d = fresh(MON)
    const s = computeStats(d, addDays(MON, 2)) // Mon + Tue missed
    expect(s.streak).toBe(0)
    expect(s.total).toBe(0)
    expect(s.days[0].penalty).toBe(20)

    complete(d, MON)
    const s2 = computeStats(d, addDays(MON, 2))
    expect(s2.days[1].penalty).toBe(20)
    expect(s2.total).toBe(120 - 20)
  })

  it('computes progress by sets, not exercises', () => {
    const d = fresh(MON)
    const items = plannedItems(d, MON)
    const log = { planned: items, done: { 'incline-pushups': [true, true] } }
    expect(progressOf(items, log)).toMatchObject({ done: 2, total: 7 })
  })

  it('keeps past days as they were when the weekly plan changes later', () => {
    const SAT = addDays(MON, -2)
    const d = fresh(SAT)
    complete(d, SAT)
    complete(d, MON)
    freezePast(d, MON) // the store does this before every change
    d.weekly[0] = 'upper' // Sundays become workout days from now on
    const s = computeStats(d, MON)
    expect(s.days[1]).toMatchObject({ hasPlan: false, penalty: 0 })
    expect(s.streak).toBe(2)
  })

  it('rounds percentages down, so only a finished day reads 100%', () => {
    expect([percent(199 / 200), percent(57 / 100), percent(2 / 3), percent(1), percent(0)]).toEqual([99, 57, 66, 100, 0])
  })

  it('freezes history when templates change later', () => {
    const d = fresh(MON)
    complete(d, MON)
    d.templates[0].exerciseIds = ['squats']
    expect(plannedItems(d, MON)).toHaveLength(5)
  })
})
