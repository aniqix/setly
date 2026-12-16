import { describe, expect, it } from 'vitest'
import { createStarterData } from './seed'
import { dueReminders, normalizeTimes, reminderTimes, setTimesFor, upcomingReminders } from './reminders'
import type { AppData } from './types'

// Jan 2026: Sun 4 (rest), Mon 5 Upper, Tue 6 Lower, Wed 7 Core
const d = (day: number, h = 0, m = 0) => new Date(2026, 0, day, h, m)

function withTimes(times: Record<number, string[]>): AppData {
  const data = createStarterData()
  data.startedOn = '2026-01-01'
  for (const [dow, list] of Object.entries(times)) data.settings = setTimesFor(data.settings, Number(dow), list)
  return data
}

describe('times', () => {
  it('normalises: drops invalid, de-duplicates, sorts', () => {
    expect(normalizeTimes(['18:30', '07:00', '18:30', '25:00', 'abc', '7:00'])).toEqual(['07:00', '18:30'])
  })
  it('always returns seven lists', () => {
    const t = reminderTimes(createStarterData().settings)
    expect(t).toHaveLength(7)
    expect(t.every((x) => x.length === 0)).toBe(true)
  })
})

describe('upcomingReminders', () => {
  it('skips rest days and past times, and is sorted', () => {
    const data = withTimes({ 0: ['18:00'], 1: ['07:00', '18:00'], 2: ['18:00'] })
    const r = upcomingReminders(data, d(4, 12), 4) // Sun noon .. Wed
    expect(r.map((x) => `${x.key} ${x.workout}`)).toEqual([
      '2026-01-05:07:00 Upper', '2026-01-05:18:00 Upper', '2026-01-06:18:00 Lower',
    ])
  })

  it('skips a day whose workout is already complete', () => {
    const data = withTimes({ 1: ['18:00'] })
    data.logs['2026-01-05'] = {
      planned: [{ exerciseId: 'plank', sets: [90] }],
      done: { plank: [true] },
    }
    expect(upcomingReminders(data, d(5, 8), 1)).toEqual([])
  })

  it('follows per-date overrides', () => {
    const data = withTimes({ 0: ['18:00'] })
    data.overrides['2026-01-04'] = 'core'
    expect(upcomingReminders(data, d(4, 8), 1).map((x) => x.workout)).toEqual(['Core'])
  })
})

describe('dueReminders', () => {
  const data = () => withTimes({ 1: ['18:00'] })

  it('fires within the catch-up window, once', () => {
    const none = dueReminders(data(), d(5, 17, 59), new Set())
    expect(none.fire).toBeNull()

    const due = dueReminders(data(), d(5, 18, 10), new Set())
    expect(due.fire).toMatchObject({ key: '2026-01-05:18:00', workout: 'Upper' })
    expect(due.fire?.title).toBe('Time for your Upper workout')
    expect(due.fire?.body).toBe('5 exercises, 7 sets to go. Tap to start.')

    const again = dueReminders(data(), d(5, 18, 11), new Set(due.seen))
    expect(again.fire).toBeNull()
  })

  it('writes the notification in Bangla when the app is set to Bangla', () => {
    const bn = data()
    bn.settings.lang = 'bn'
    const due = dueReminders(bn, d(5, 18, 10), new Set())
    expect(due.fire?.title).toBe('Upper ওয়ার্কআউটের সময় হয়েছে')
    expect(due.fire?.body).toBe('5টি ব্যায়াম, আরও 7 সেট বাকি। শুরু করতে ট্যাপ করুন।')
  })

  it('does not fire a stale reminder (app opened hours later)', () => {
    expect(dueReminders(data(), d(5, 21), new Set()).fire).toBeNull()
  })

  it('marks a reminder seen but stays quiet if the workout is done', () => {
    const dt = data()
    dt.logs['2026-01-05'] = { planned: [{ exerciseId: 'plank', sets: [90] }], done: { plank: [true] } }
    const r = dueReminders(dt, d(5, 18, 5), new Set())
    expect(r.fire).toBeNull()
    expect(r.seen).toEqual(['2026-01-05:18:00'])
  })

  it('shows only the latest when several are due together', () => {
    const dt = withTimes({ 1: ['18:00', '18:10', '18:20'] })
    const r = dueReminders(dt, d(5, 18, 25), new Set())
    expect(r.fire?.time).toBe('18:20')
    expect(r.seen).toHaveLength(3)
  })

  it('treats a 1 AM reminder as belonging to the previous app day', () => {
    // Tue 1:00 AM is still Monday (Upper) because the day ends at 4 AM
    const dt = withTimes({ 2: ['01:00'] })
    const r = dueReminders(dt, d(6, 1, 5), new Set())
    expect(r.fire).toMatchObject({ key: '2026-01-06:01:00', appDay: '2026-01-05', workout: 'Upper' })
  })
})
