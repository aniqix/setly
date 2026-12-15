import { describe, expect, it } from 'vitest'
import { AI_PROMPT } from './importPrompt'
import { parseImport } from './importPlan'

describe('AI prompt', () => {
  it('contains an example that the importer accepts without warnings', () => {
    const r = parseImport(AI_PROMPT)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.warnings).toEqual([])
      expect(r.plan.exercises).toHaveLength(4)
      expect(r.plan.workouts).toHaveLength(2)
      expect(r.plan.week?.filter(Boolean)).toHaveLength(4)
    }
  })
})
