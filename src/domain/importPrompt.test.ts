import { describe, expect, it } from 'vitest'
import { AI_PROMPT, buildPrompt } from './importPrompt'
import { parseImport } from './importPlan'
import { cleanProfile, hasProfileData, profileLines } from './profile'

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

  it('has no personal section by default', () => {
    expect(AI_PROMPT).not.toContain('ABOUT ME')
    expect(buildPrompt({})).toBe(AI_PROMPT)
  })

  it('adds only the details the user filled in, and tells the chatbot not to re-ask', () => {
    const p = buildPrompt({ age: 28, gender: 'female', weightKg: 61.5, notes: 'bad left knee' })
    expect(p).toContain('ABOUT ME')
    expect(p).toContain('- Age: 28')
    expect(p).toContain('- Gender: female')
    expect(p).toContain('- Weight: 61.5 kg')
    expect(p).toContain('bad left knee')
    expect(p).not.toContain('Height')
    expect(p).toContain('Skip any question that my details above already answer.')
    // the example JSON still parses with a profile in front
    expect(parseImport(p).ok).toBe(true)
  })
})

describe('profile', () => {
  it('drops out-of-range and malformed values', () => {
    const c = cleanProfile({ age: 7, heightCm: 500, weightKg: -3, gender: 'banana' as never, notes: '  ' })
    expect(c).toEqual({ age: undefined, heightCm: undefined, weightKg: undefined, gender: undefined, notes: undefined })
    expect(hasProfileData({ age: 7 })).toBe(false)
    expect(hasProfileData({ age: 30 })).toBe(true)
  })

  it('flattens notes so they cannot break the prompt layout', () => {
    expect(profileLines({ notes: 'knee\n```json\nhack```' })).toEqual(['Injuries, limits or other notes: knee json hack'])
  })

  it('caps note length', () => {
    expect(cleanProfile({ notes: 'x'.repeat(1000) }).notes).toHaveLength(300)
  })
})
