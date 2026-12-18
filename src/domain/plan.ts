import type { AppData, Exercise, PlannedItem, Template } from './types'
import { addDays, dowOf } from './dates'

export function templateIdFor(data: AppData, date: string): string | null {
  if (date in data.overrides) return data.overrides[date]
  return data.weekly[dowOf(date)] ?? null
}

export function templateFor(data: AppData, date: string): Template | null {
  const id = templateIdFor(data, date)
  return data.templates.find((t) => t.id === id) ?? null
}

export function resolvePlan(data: AppData, date: string): PlannedItem[] {
  const tpl = templateFor(data, date)
  if (!tpl) return []
  const items: PlannedItem[] = []
  for (const id of tpl.exerciseIds) {
    const e = data.exercises.find((x) => x.id === id)
    if (e && e.sets.length > 0) items.push({ exerciseId: e.id, sets: [...e.sets] })
  }
  return items
}

/** The logged snapshot wins, so editing a template never rewrites history. */
export function plannedItems(data: AppData, date: string): PlannedItem[] {
  return data.logs[date]?.planned ?? resolvePlan(data, date)
}

/** Snapshot every untouched past day, so a later change to the week or a workout cannot rewrite its score. */
export function freezePast(data: AppData, today: string) {
  for (let d = data.startedOn; d < today; d = addDays(d, 1)) data.logs[d] ??= { planned: resolvePlan(data, d), done: {} }
}

export function exerciseById(data: AppData, id: string): Exercise | undefined {
  return data.exercises.find((e) => e.id === id)
}
