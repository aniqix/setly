import type { AppData, Exercise, Template } from './types'
import { dayKey } from './dates'

const ex = (
  id: string,
  name: string,
  type: Exercise['type'],
  group: Exercise['group'],
  sets: number[],
  extra: Partial<Exercise> = {},
): Exercise => ({ id, name, type, group, sets, perSide: false, restSec: 60, ...extra })

export const STARTER_EXERCISES: Exercise[] = [
  ex('incline-pushups', 'Incline push-ups', 'reps', 'upper', [25, 50], { restSec: 90 }),
  ex('barbell-press', 'Overhead barbell press', 'weighted', 'upper', [25, 50], { restSec: 90 }),
  ex('bicep-curl', 'Bicep curls', 'reps', 'upper', [25], { perSide: true }),
  ex('forearm-gripper', 'Forearm gripper', 'reps', 'upper', [5], { perSide: true, restSec: 30 }),
  ex('forearm-stretch', 'Forearm stretching', 'timed', 'upper', [300], { perSide: true, restSec: 30 }),
  ex('squats', 'Squats', 'reps', 'lower', [30]),
  ex('leg-raise', 'Leg raises', 'reps', 'core', [10, 10], { restSec: 45 }),
  ex('mountain-climbers', 'Mountain climbers', 'reps', 'core', [50], { restSec: 45 }),
  ex('toe-touches', 'Toe touches', 'reps', 'core', [20], { restSec: 30 }),
  ex('plank', 'Plank', 'timed', 'core', [90], { restSec: 45 }),
]

export const STARTER_TEMPLATES: Template[] = [
  {
    id: 'upper',
    name: 'Upper',
    exerciseIds: ['incline-pushups', 'barbell-press', 'bicep-curl', 'forearm-gripper', 'forearm-stretch'],
  },
  { id: 'lower', name: 'Lower', exerciseIds: ['squats', 'leg-raise', 'mountain-climbers'] },
  {
    id: 'core',
    name: 'Core',
    exerciseIds: ['toe-touches', 'plank', 'leg-raise', 'mountain-climbers'],
  },
]

/** Sun Rest, Mon Upper, Tue Lower, Wed Core, Thu Upper, Fri Lower, Sat Core */
export const STARTER_WEEK: (string | null)[] = [
  null,
  'upper',
  'lower',
  'core',
  'upper',
  'lower',
  'core',
]

export function createStarterData(now: Date = new Date()): AppData {
  return {
    version: 1,
    startedOn: dayKey(now),
    exercises: structuredClone(STARTER_EXERCISES),
    templates: structuredClone(STARTER_TEMPLATES),
    weekly: [...STARTER_WEEK],
    overrides: {},
    logs: {},
    settings: { unit: 'kg', theme: 'dark' },
    updatedAt: 0,
  }
}
