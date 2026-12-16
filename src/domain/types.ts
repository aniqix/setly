export type ExerciseType = 'reps' | 'timed' | 'weighted'
export type MuscleGroup = 'upper' | 'lower' | 'core' | 'other'

export interface Exercise {
  id: string
  name: string
  type: ExerciseType
  group: MuscleGroup
  /** One target per set: reps for reps/weighted, seconds for timed. */
  sets: number[]
  /** Done once per side (left, then right). */
  perSide: boolean
  restSec: number
  /** Optional working weight, in kg, for weighted exercises. */
  weightKg?: number
  notes?: string
}

export interface Template {
  id: string
  name: string
  exerciseIds: string[]
}

export interface PlannedItem {
  exerciseId: string
  sets: number[]
}

export interface DayLog {
  /** Snapshot of the plan at the time the day was first touched. */
  planned: PlannedItem[]
  /** done[exerciseId][setIndex] */
  done: Record<string, boolean[]>
}

export type Gender = 'female' | 'male' | 'non-binary' | 'other'

/** All optional. Used only to personalise the AI prompt, and only when the user chooses to include it. */
export interface Profile {
  age?: number
  gender?: Gender
  heightCm?: number
  weightKg?: number
  /** Injuries, limits, equipment, anything the AI should know. */
  notes?: string
  /** User dismissed the "add your details" card on Today. */
  bannerDismissed?: boolean
}

export interface Settings {
  unit: 'kg' | 'lb'
  theme: 'dark' | 'light'
  lang?: 'en' | 'bn'
  /** Bell and countdown beeps in guided sessions. Undefined means on. */
  sound?: boolean
  /** Reminder times as "HH:MM" per calendar weekday, index 0 = Sunday. Shared across devices. */
  reminders?: { times: string[][] }
  profile?: Profile
}

export interface AppData {
  version: 1
  /** First day that can score points or be penalised (YYYY-MM-DD). */
  startedOn: string
  exercises: Exercise[]
  templates: Template[]
  /** Index 0 = Sunday ... 6 = Saturday. null = rest day. */
  weekly: (string | null)[]
  /** Per-date override of the weekly plan. null = rest day. */
  overrides: Record<string, string | null>
  logs: Record<string, DayLog>
  settings: Settings
  /** ms since epoch of the last change; 0 for a pristine starter plan. */
  updatedAt: number
}
