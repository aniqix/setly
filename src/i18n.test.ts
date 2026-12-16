import { describe, expect, it } from 'vitest'
import { BN, translate } from './i18n'

const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('i18n', () => {
  it('every Bangla string keeps exactly the placeholders of its English key', () => {
    for (const [en, bn] of Object.entries(BN)) expect([en, slots(bn)]).toEqual([en, slots(en)])
  })

  it('translates, fills values, and falls back to English', () => {
    expect(translate('bn', '{n} reps', { n: 12 })).toBe('12 রেপ')
    expect(translate('en', '{n} reps', { n: 12 })).toBe('12 reps')
    expect(translate(undefined, 'Today')).toBe('Today')
    expect(translate('bn', 'No such text')).toBe('No such text')
  })
})
