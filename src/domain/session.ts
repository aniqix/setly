import type { AppData, ExerciseType } from './types'
import { exerciseById, plannedItems } from './plan'

/** Short pause between the left and right side of the same set. */
export const SWITCH_SIDES_SEC = 10

export interface SessionStep {
  key: string
  exerciseId: string
  name: string
  type: ExerciseType
  setIndex: number
  setCount: number
  side: 'left' | 'right' | null
  /** Reps, or seconds for timed exercises. */
  target: number
  weightKg?: number
  /** Rest after this step; the caller skips it after the final step. */
  restAfterSec: number
  /** True when finishing this step finishes the set (right side, or no sides). */
  completesSet: boolean
}

/** Remaining (not yet ticked) sets of a day, in plan order, one step per side. */
export function buildSteps(data: AppData, date: string): SessionStep[] {
  const steps: SessionStep[] = []
  const log = data.logs[date]
  for (const item of plannedItems(data, date)) {
    const ex = exerciseById(data, item.exerciseId)
    if (!ex) continue
    const flags = log?.done[item.exerciseId] ?? []
    item.sets.forEach((target, setIndex) => {
      if (flags[setIndex]) return
      const base = {
        exerciseId: ex.id,
        name: ex.name,
        type: ex.type,
        setIndex,
        setCount: item.sets.length,
        target,
        weightKg: ex.weightKg,
      }
      if (ex.perSide) {
        steps.push({ ...base, key: `${ex.id}:${setIndex}:l`, side: 'left', restAfterSec: SWITCH_SIDES_SEC, completesSet: false })
        steps.push({ ...base, key: `${ex.id}:${setIndex}:r`, side: 'right', restAfterSec: ex.restSec, completesSet: true })
      } else {
        steps.push({ ...base, key: `${ex.id}:${setIndex}`, side: null, restAfterSec: ex.restSec, completesSet: true })
      }
    })
  }
  return steps
}
