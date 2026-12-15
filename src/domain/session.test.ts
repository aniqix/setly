import { describe, expect, it } from 'vitest'
import { createStarterData } from './seed'
import { buildSteps, SWITCH_SIDES_SEC } from './session'

const MON = '2026-01-05' // Upper: pushups 2, press 2, curl 1 (per side), gripper 1 (per side), stretch 1 (per side)

describe('buildSteps', () => {
  it('creates one step per set and two per side for per-side exercises', () => {
    const steps = buildSteps(createStarterData(), MON)
    // 2 + 2 + (1*2) + (1*2) + (1*2)
    expect(steps).toHaveLength(10)
    expect(steps.map((s) => s.name).slice(0, 2)).toEqual(['Incline push-ups', 'Incline push-ups'])
    expect(steps[0]).toMatchObject({ setIndex: 0, setCount: 2, target: 25, side: null, completesSet: true })
    expect(steps[1].target).toBe(50)
  })

  it('does the left side first, then right, and only the right completes the set', () => {
    const steps = buildSteps(createStarterData(), MON)
    const curls = steps.filter((s) => s.exerciseId === 'bicep-curl')
    expect(curls.map((s) => [s.side, s.completesSet])).toEqual([['left', false], ['right', true]])
    expect(curls[0].restAfterSec).toBe(SWITCH_SIDES_SEC)
    expect(curls[1].restAfterSec).toBe(60)
  })

  it('skips sets that are already done', () => {
    const d = createStarterData()
    d.logs[MON] = {
      planned: [{ exerciseId: 'incline-pushups', sets: [25, 50] }, { exerciseId: 'plank', sets: [90] }],
      done: { 'incline-pushups': [true, false] },
    }
    const steps = buildSteps(d, MON)
    expect(steps.map((s) => `${s.exerciseId}:${s.setIndex}`)).toEqual(['incline-pushups:1', 'plank:0'])
  })

  it('is empty on a rest day or when everything is done', () => {
    expect(buildSteps(createStarterData(), '2026-01-04')).toEqual([])
  })
})
