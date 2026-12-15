import type { AppData, Exercise, ExerciseType, MuscleGroup } from './types'

export type ParsedExercise = Omit<Exercise, 'id'>

export interface ParsedPlan {
  exercises: ParsedExercise[]
  workouts: { name: string; exercises: string[] }[]
  /** Index 0 = Sunday ... 6 = Saturday; a workout name or null for rest. Null when the JSON has no "week". */
  week: (string | null)[] | null
}

export type ParseResult =
  | { ok: true; plan: ParsedPlan; warnings: string[] }
  | { ok: false; errors: string[] }

export const LIMITS = { exercises: 60, workouts: 14, sets: 20, reps: 1000, seconds: 3600, restSec: 600, weightKg: 500, name: 60 }

const DAY_KEYS: Record<string, number> = {
  sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6, sat: 6,
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function toNum(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v)
  return null
}

/** Chatbots wrap JSON in prose and code fences; pull out the object. */
function extractJson(text: string): string | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  const candidate = fenced ? fenced[1] : text
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  return start >= 0 && end > start ? candidate.slice(start, end + 1) : null
}

function parseLoose(raw: string): { value: unknown } | { error: string } {
  try {
    return { value: JSON.parse(raw) }
  } catch (first) {
    // Common chatbot slips: curly quotes and trailing commas.
    const repaired = raw.replace(/[“”]/g, '"').replace(/,(\s*[}\]])/g, '$1')
    try {
      return { value: JSON.parse(repaired) }
    } catch {
      return { error: first instanceof Error ? first.message : 'Invalid JSON' }
    }
  }
}

function normType(v: unknown): ExerciseType | null {
  const t = typeof v === 'string' ? v.trim().toLowerCase() : ''
  if (t === 'reps' || t === 'timed' || t === 'weighted') return t
  if (['time', 'timer', 'duration', 'hold', 'seconds'].includes(t)) return 'timed'
  if (['weight', 'weights', 'barbell', 'dumbbell'].includes(t)) return 'weighted'
  return null
}

function normGroup(v: unknown): MuscleGroup {
  const g = typeof v === 'string' ? v.trim().toLowerCase() : ''
  if (g === 'upper' || g === 'lower' || g === 'core' || g === 'other') return g
  if (['legs', 'leg', 'glutes'].includes(g)) return 'lower'
  if (['chest', 'back', 'arms', 'arm', 'shoulders', 'push', 'pull', 'upper body'].includes(g)) return 'upper'
  if (['abs', 'abdominals', 'abdomen'].includes(g)) return 'core'
  return 'other'
}

const label = (i: number, name?: string) => (name ? `Exercise "${name}"` : `Exercise #${i + 1}`)

export function parseImport(text: string): ParseResult {
  if (!text.trim()) return { ok: false, errors: ['Paste the JSON your chatbot gave you.'] }
  const raw = extractJson(text)
  if (!raw) return { ok: false, errors: ['No JSON found. Paste the whole reply, including the part that starts with { and ends with }.'] }
  const parsed = parseLoose(raw)
  if ('error' in parsed) {
    return { ok: false, errors: [`This is not valid JSON (${parsed.error}). Ask the chatbot: "Reply again with only valid JSON in one code block."`] }
  }
  const root = parsed.value
  if (!isObj(root)) return { ok: false, errors: ['The JSON must be an object like { "exercises": [...] }.'] }

  const errors: string[] = []
  const warnings: string[] = []

  // ---- exercises
  const exercises: ParsedExercise[] = []
  if (!Array.isArray(root.exercises) || root.exercises.length === 0) {
    errors.push('"exercises" must be a non-empty list.')
  } else {
    if (root.exercises.length > LIMITS.exercises) errors.push(`Too many exercises (${root.exercises.length}). The limit is ${LIMITS.exercises}.`)
    const seen = new Set<string>()
    root.exercises.slice(0, LIMITS.exercises).forEach((e, i) => {
      if (!isObj(e)) return errors.push(`${label(i)} must be an object.`)
      const name = typeof e.name === 'string' ? e.name.trim() : ''
      if (!name) return errors.push(`${label(i)} needs a "name".`)
      if (name.length > LIMITS.name) return errors.push(`${label(i, name.slice(0, 20) + '…')} has a name longer than ${LIMITS.name} characters.`)
      const key = name.toLowerCase()
      if (seen.has(key)) return warnings.push(`"${name}" appears twice; the first one is used.`)
      seen.add(key)

      let type = normType(e.type)
      if (!type) {
        if (e.type !== undefined) warnings.push(`${label(i, name)}: unknown type "${String(e.type)}", treated as reps.`)
        type = 'reps'
      }
      const max = type === 'timed' ? LIMITS.seconds : LIMITS.reps

      let sets: number[] | null = null
      if (Array.isArray(e.sets)) {
        const nums = e.sets.map(toNum)
        if (nums.length > 0 && nums.length <= LIMITS.sets && nums.every((n) => n !== null && n >= 1 && n <= max)) {
          sets = nums.map((n) => Math.round(n as number))
        }
      } else {
        // Shorthand: "sets": 3 with "reps" / "seconds" / "target".
        const count = toNum(e.sets)
        const target = toNum(type === 'timed' ? (e.seconds ?? e.target ?? e.reps) : (e.reps ?? e.target ?? e.seconds))
        if (count !== null && target !== null && count >= 1 && count <= LIMITS.sets && target >= 1 && target <= max) {
          sets = Array.from({ length: Math.round(count) }, () => Math.round(target))
        }
      }
      if (!sets) {
        return errors.push(
          `${label(i, name)}: "sets" must be a list with one number per set, like [10, 10, 10]` +
            `${type === 'timed' ? ' (seconds, up to 3600)' : ' (reps, up to 1000)'}, at most ${LIMITS.sets} sets.`,
        )
      }

      let restSec = 60
      if (e.restSec !== undefined) {
        const r = toNum(e.restSec)
        if (r !== null && r >= 0 && r <= LIMITS.restSec) restSec = Math.round(r)
        else warnings.push(`${label(i, name)}: "restSec" must be 0 to ${LIMITS.restSec}; using 60.`)
      }

      const out: ParsedExercise = {
        name, type, group: normGroup(e.group), sets, restSec,
        perSide: (e.perSide ?? e.per_side) === true,
      }
      if (type === 'weighted' && e.weightKg !== undefined) {
        const w = toNum(e.weightKg)
        if (w !== null && w > 0 && w <= LIMITS.weightKg) out.weightKg = w
        else warnings.push(`${label(i, name)}: ignored an invalid "weightKg".`)
      }
      if (typeof e.notes === 'string' && e.notes.trim()) out.notes = e.notes.trim().slice(0, 200)
      exercises.push(out)
    })
  }

  // ---- workouts
  const workouts: ParsedPlan['workouts'] = []
  if (root.workouts !== undefined) {
    if (!Array.isArray(root.workouts)) errors.push('"workouts" must be a list.')
    else {
      if (root.workouts.length > LIMITS.workouts) errors.push(`Too many workouts (${root.workouts.length}). The limit is ${LIMITS.workouts}.`)
      root.workouts.slice(0, LIMITS.workouts).forEach((w, i) => {
        if (!isObj(w)) return errors.push(`Workout #${i + 1} must be an object.`)
        const name = typeof w.name === 'string' ? w.name.trim() : ''
        if (!name) return errors.push(`Workout #${i + 1} needs a "name".`)
        if (!Array.isArray(w.exercises)) return errors.push(`Workout "${name}": "exercises" must be a list of exercise names.`)
        const names = w.exercises
          .map((x) => (typeof x === 'string' ? x : isObj(x) && typeof x.name === 'string' ? x.name : ''))
          .map((x) => x.trim())
          .filter(Boolean)
        workouts.push({ name: name.slice(0, LIMITS.name), exercises: names })
      })
    }
  }

  // ---- week
  let week: ParsedPlan['week'] = null
  if (root.week !== undefined && root.week !== null) {
    if (!isObj(root.week)) errors.push('"week" must be an object like { "monday": "Upper", "sunday": null }.')
    else {
      week = Array<string | null>(7).fill(null)
      for (const [k, v] of Object.entries(root.week)) {
        const dow = DAY_KEYS[k.trim().toLowerCase()]
        if (dow === undefined) {
          warnings.push(`"week" has an unknown day "${k}", ignored.`)
          continue
        }
        const s = typeof v === 'string' ? v.trim() : ''
        week[dow] = s && !['rest', 'off', 'none'].includes(s.toLowerCase()) ? s : null
      }
    }
  }

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, plan: { exercises, workouts, week }, warnings }
}

export interface ImportSummary {
  addedExercises: number
  reusedExercises: number
  addedWorkouts: number
  weekReplaced: boolean
  warnings: string[]
}

/**
 * Add a parsed plan to `draft` in place. Existing exercises with the same name
 * are kept untouched and reused. The weekly schedule changes only if asked.
 */
export function mergePlan(draft: AppData, plan: ParsedPlan, opts: { replaceWeek: boolean }): ImportSummary {
  const summary: ImportSummary = { addedExercises: 0, reusedExercises: 0, addedWorkouts: 0, weekReplaced: false, warnings: [] }
  const byName = new Map(draft.exercises.map((e) => [e.name.toLowerCase(), e.id]))

  for (const e of plan.exercises) {
    if (byName.has(e.name.toLowerCase())) {
      summary.reusedExercises++
      continue
    }
    const id = crypto.randomUUID()
    draft.exercises.push({ ...e, id })
    byName.set(e.name.toLowerCase(), id)
    summary.addedExercises++
  }

  const templateByName = new Map(draft.templates.map((t) => [t.name.toLowerCase(), t.id]))
  const importedWorkout = new Map<string, string>() // imported name -> template id
  for (const w of plan.workouts) {
    const ids: string[] = []
    for (const n of w.exercises) {
      const id = byName.get(n.toLowerCase())
      if (!id) summary.warnings.push(`Workout "${w.name}": "${n}" is not in the exercise list, skipped.`)
      else if (!ids.includes(id)) ids.push(id)
    }
    if (ids.length === 0) {
      summary.warnings.push(`Workout "${w.name}" has no usable exercises, skipped.`)
      continue
    }
    let name = w.name
    for (let n = 2; templateByName.has(name.toLowerCase()); n++) name = `${w.name} (${n})`
    const id = crypto.randomUUID()
    draft.templates.push({ id, name, exerciseIds: ids })
    templateByName.set(name.toLowerCase(), id)
    importedWorkout.set(w.name.toLowerCase(), id)
    summary.addedWorkouts++
  }

  if (opts.replaceWeek && plan.week) {
    draft.weekly = plan.week.map((n) => {
      if (!n) return null
      const id = importedWorkout.get(n.toLowerCase()) ?? templateByName.get(n.toLowerCase())
      if (!id) summary.warnings.push(`Week: no workout named "${n}", that day is a rest day.`)
      return id ?? null
    })
    summary.weekReplaced = true
  }
  return summary
}
