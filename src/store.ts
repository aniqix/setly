import { create } from 'zustand'
import type { AppData, DayLog, Exercise, Settings, Template } from './domain/types'
import { canEditDay, dayKey } from './domain/dates'
import { freezePast, plannedItems, resolvePlan } from './domain/plan'
import { createStarterData } from './domain/seed'
import { mergePlan, type ImportSummary, type ParsedPlan } from './domain/importPlan'

const STORAGE_KEY = 'repwise:data:v1'

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppData
      if (parsed?.version === 1) return parsed
    }
  } catch {
    /* fall through to a fresh start */
  }
  return createStarterData()
}

interface Store {
  data: AppData
  /** Replace everything (cloud pull, reset). Does not bump updatedAt. */
  replaceAll: (data: AppData) => void
  resetToStarter: () => void
  toggleSet: (date: string, exerciseId: string, index: number) => void
  toggleExercise: (date: string, exerciseId: string) => void
  /** Idempotent: used by guided sessions, which must never untick a set. */
  setSetDone: (date: string, exerciseId: string, index: number, done: boolean) => void
  setOverride: (date: string, templateId: string | null | undefined) => void
  upsertExercise: (exercise: Exercise) => void
  deleteExercise: (id: string) => void
  upsertTemplate: (template: Template) => void
  deleteTemplate: (id: string) => void
  setWeekly: (dow: number, templateId: string | null) => void
  importPlan: (plan: ParsedPlan, opts: { replaceWeek: boolean }) => ImportSummary
  updateSettings: (patch: Partial<Settings>) => void
}

export const useStore = create<Store>((set, get) => {
  /** Apply a change to a draft copy, stamp it and persist. */
  const commit = (fn: (draft: AppData) => void) => {
    const draft = structuredClone(get().data)
    freezePast(draft, dayKey())
    fn(draft)
    draft.updatedAt = Date.now()
    set({ data: draft })
  }

  /** Get-or-create the log for a date; false if the date is not editable. */
  const logFor = (draft: AppData, date: string): DayLog | null => {
    if (!canEditDay(date, dayKey())) return null
    return (draft.logs[date] ??= { planned: plannedItems(draft, date), done: {} })
  }

  return {
    data: load(),
    replaceAll: (data) => set({ data }),
    resetToStarter: () => commit((d) => Object.assign(d, { ...createStarterData(), settings: d.settings })),

    toggleSet: (date, exerciseId, index) =>
      commit((d) => {
        const log = logFor(d, date)
        const item = log?.planned.find((p) => p.exerciseId === exerciseId)
        if (!log || !item) return
        const flags = (log.done[exerciseId] ??= item.sets.map(() => false))
        flags[index] = !flags[index]
      }),

    setSetDone: (date, exerciseId, index, done) =>
      commit((d) => {
        const log = logFor(d, date)
        const item = log?.planned.find((p) => p.exerciseId === exerciseId)
        if (!log || !item) return
        const flags = (log.done[exerciseId] ??= item.sets.map(() => false))
        flags[index] = done
      }),

    toggleExercise: (date, exerciseId) =>
      commit((d) => {
        const log = logFor(d, date)
        const item = log?.planned.find((p) => p.exerciseId === exerciseId)
        if (!log || !item) return
        const all = (log.done[exerciseId] ?? []).filter(Boolean).length === item.sets.length
        log.done[exerciseId] = item.sets.map(() => !all)
      }),

    setOverride: (date, templateId) =>
      commit((d) => {
        if (!canEditDay(date, dayKey())) return
        if (templateId === undefined) delete d.overrides[date]
        else d.overrides[date] = templateId
        const log = d.logs[date]
        if (log) {
          const planned = resolvePlan(d, date)
          const done: Record<string, boolean[]> = {}
          for (const p of planned) {
            const old = log.done[p.exerciseId] ?? []
            done[p.exerciseId] = p.sets.map((_, i) => !!old[i])
          }
          d.logs[date] = { planned, done }
        }
      }),

    upsertExercise: (exercise) =>
      commit((d) => {
        const i = d.exercises.findIndex((e) => e.id === exercise.id)
        if (i >= 0) d.exercises[i] = exercise
        else d.exercises.push(exercise)
      }),

    deleteExercise: (id) =>
      commit((d) => {
        d.exercises = d.exercises.filter((e) => e.id !== id)
        for (const t of d.templates) t.exerciseIds = t.exerciseIds.filter((x) => x !== id)
      }),

    upsertTemplate: (template) =>
      commit((d) => {
        const i = d.templates.findIndex((t) => t.id === template.id)
        if (i >= 0) d.templates[i] = template
        else d.templates.push(template)
      }),

    deleteTemplate: (id) =>
      commit((d) => {
        d.templates = d.templates.filter((t) => t.id !== id)
        d.weekly = d.weekly.map((w) => (w === id ? null : w))
        for (const k of Object.keys(d.overrides)) if (d.overrides[k] === id) delete d.overrides[k]
      }),

    setWeekly: (dow, templateId) =>
      commit((d) => {
        d.weekly[dow] = templateId
      }),

    importPlan: (plan, opts) => {
      let summary!: ImportSummary
      commit((d) => {
        summary = mergePlan(d, plan, opts)
      })
      return summary
    },

    updateSettings: (patch) =>
      commit((d) => {
        d.settings = { ...d.settings, ...patch }
      }),
  }
})

useStore.subscribe((s) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s.data))
  } catch {
    /* storage full or unavailable: keep working in memory */
  }
})

export function clearLocalData() {
  localStorage.removeItem(STORAGE_KEY)
  useStore.getState().replaceAll(createStarterData())
}
