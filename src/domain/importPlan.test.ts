import { describe, expect, it } from 'vitest'
import { mergePlan, parseImport, type ParsedPlan } from './importPlan'
import { createStarterData } from './seed'

const GOOD = {
  exercises: [
    { name: 'Push-ups', type: 'reps', group: 'upper', sets: [10, 10, 8], restSec: 45 },
    { name: 'Plank', type: 'timed', group: 'core', sets: [45, 45] },
    { name: 'Goblet squat', type: 'weighted', group: 'lower', sets: 3, reps: 12, weightKg: 16 },
    { name: 'Side plank', type: 'timed', group: 'core', sets: [30], perSide: true },
  ],
  workouts: [
    { name: 'Push', exercises: ['Push-ups', 'Plank'] },
    { name: 'Legs', exercises: ['Goblet squat', 'Side plank', 'Mystery move'] },
  ],
  week: { monday: 'Push', Wednesday: 'Legs', friday: 'push', sunday: null },
}

const ok = (text: string) => {
  const r = parseImport(text)
  if (!r.ok) throw new Error(r.errors.join('; '))
  return r
}

describe('parseImport', () => {
  it('parses plain JSON, shorthand sets and per-side flags', () => {
    const { plan, warnings } = ok(JSON.stringify(GOOD))
    expect(plan.exercises).toHaveLength(4)
    expect(plan.exercises[2].sets).toEqual([12, 12, 12])
    expect(plan.exercises[2].weightKg).toBe(16)
    expect(plan.exercises[3].perSide).toBe(true)
    expect(plan.week).toEqual([null, 'Push', null, 'Legs', null, 'push', null])
    expect(warnings).toEqual([])
  })

  it('finds JSON inside a chatbot reply with prose and code fences', () => {
    const reply = `Sure! Here is your plan:\n\n\`\`\`json\n${JSON.stringify(GOOD, null, 2)}\n\`\`\`\n\nEnjoy!`
    expect(ok(reply).plan.workouts).toHaveLength(2)
  })

  it('repairs curly quotes and trailing commas', () => {
    const messy = '{ “exercises”: [ { “name”: “Squat”, “sets”: [10,10,], }, ], }'
    expect(ok(messy).plan.exercises[0]).toMatchObject({ name: 'Squat', sets: [10, 10] })
  })

  it('explains what is wrong instead of failing silently', () => {
    expect(parseImport('').ok).toBe(false)
    expect(parseImport('hello there')).toMatchObject({ ok: false, errors: [expect.stringContaining('No JSON found')] })
    expect(parseImport('{ "exercises": [ { "name": "x", ')).toMatchObject({ ok: false })

    const bad = parseImport(JSON.stringify({ exercises: [{ name: 'Curl', sets: 'lots' }, { sets: [5] }, { name: 'Run', sets: [0] }] }))
    expect(bad.ok).toBe(false)
    if (!bad.ok) {
      expect(bad.errors).toHaveLength(3)
      expect(bad.errors[0]).toContain('"Curl"')
      expect(bad.errors[1]).toContain('needs a "name"')
    }
  })

  it('enforces limits and warns on odd values', () => {
    expect(parseImport(JSON.stringify({ exercises: [{ name: 'a', sets: [5000] }] })).ok).toBe(false)
    const r = ok(JSON.stringify({ exercises: [{ name: 'A', type: 'cardio', sets: [5], restSec: 9999 }, { name: 'a', sets: [5] }] }))
    expect(r.plan.exercises).toHaveLength(1)
    expect(r.plan.exercises[0]).toMatchObject({ type: 'reps', restSec: 60 })
    expect(r.warnings).toHaveLength(3)
  })
})

describe('mergePlan', () => {
  const plan = (): ParsedPlan => ok(JSON.stringify(GOOD)).plan

  it('adds exercises and workouts, reuses same-named ones, never touches the week by default', () => {
    const d = createStarterData()
    d.exercises.push({ id: 'mine', name: 'push-ups', type: 'reps', group: 'upper', sets: [99], perSide: false, restSec: 30 })
    const before = [...d.weekly]
    const s = mergePlan(d, plan(), { replaceWeek: false })
    expect(s).toMatchObject({ addedExercises: 2, reusedExercises: 2, addedWorkouts: 2, weekReplaced: false }) // Push-ups (yours) and Plank (starter) reused
    expect(d.exercises.find((e) => e.id === 'mine')?.sets).toEqual([99]) // untouched
    const push = d.templates.find((t) => t.name === 'Push')!
    expect(push.exerciseIds[0]).toBe('mine') // reused id
    expect(d.weekly).toEqual(before)
    expect(s.warnings).toEqual(['Workout "Legs": "Mystery move" is not in the exercise list, skipped.'])
  })

  it('replaces the week on request, matching names case-insensitively', () => {
    const d = createStarterData()
    mergePlan(d, plan(), { replaceWeek: true })
    const id = (n: string) => d.templates.find((t) => t.name === n)!.id
    expect(d.weekly).toEqual([null, id('Push'), null, id('Legs'), null, id('Push'), null])
  })

  it('renames a workout that collides with an existing one', () => {
    const d = createStarterData()
    const p = ok(JSON.stringify({ exercises: [{ name: 'Squats', sets: [5] }], workouts: [{ name: 'Lower', exercises: ['Squats'] }], week: { tuesday: 'Lower' } })).plan
    mergePlan(d, p, { replaceWeek: true })
    expect(d.templates.map((t) => t.name)).toContain('Lower (2)')
    expect(d.weekly[2]).toBe(d.templates.find((t) => t.name === 'Lower (2)')!.id)
  })

  it('skips workouts with no usable exercises and sends unknown week names to rest', () => {
    const d = createStarterData()
    const p = ok(JSON.stringify({ exercises: [{ name: 'A', sets: [1] }], workouts: [{ name: 'Empty', exercises: ['Nope'] }], week: { monday: 'Empty' } })).plan
    const s = mergePlan(d, p, { replaceWeek: true })
    expect(s.addedWorkouts).toBe(0)
    expect(d.weekly[1]).toBeNull()
    expect(s.warnings.some((w) => w.includes('Week: no workout named "Empty"'))).toBe(true)
  })
})
