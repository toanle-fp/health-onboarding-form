import { describe, expect, it } from 'vitest'
import {
  groupConditionsByCategory,
  needsMedicalClearance,
  toggleCondition,
} from './healthConditions'

describe('toggleCondition', () => {
  it('selecting "none" clears every other condition', () => {
    expect(toggleCondition(['asthma'], 'none', true)).toEqual(['none'])
  })

  it('selecting a condition clears "none"', () => {
    expect(toggleCondition(['none'], 'asthma', true)).toEqual(['asthma'])
  })

  it('adds a condition to the existing selection', () => {
    expect(toggleCondition(['asthma'], 'arthritis', true)).toEqual(['asthma', 'arthritis'])
  })

  it('unchecking removes only that condition', () => {
    expect(toggleCondition(['asthma', 'arthritis'], 'asthma', false)).toEqual(['arthritis'])
  })

  it('does not add a duplicate', () => {
    expect(toggleCondition(['asthma'], 'asthma', true)).toEqual(['asthma'])
  })
})

describe('needsMedicalClearance', () => {
  it('is false when no selected condition needs clearance', () => {
    expect(needsMedicalClearance(['asthma'])).toBe(false)
  })

  it('is true when any selected condition needs clearance', () => {
    expect(needsMedicalClearance(['asthma', 'pregnancy'])).toBe(true)
  })

  it('ignores unknown ids', () => {
    expect(needsMedicalClearance(['not-a-condition'])).toBe(false)
  })
})

describe('groupConditionsByCategory', () => {
  it('leaves out "None of the above"', () => {
    const ids = groupConditionsByCategory().flatMap((group) => group.conditions.map((c) => c.id))
    expect(ids).not.toContain('none')
  })

  it('keeps categories in the order they first appear, with readable labels', () => {
    expect(groupConditionsByCategory().map((group) => group.label)).toEqual([
      'Heart and circulation',
      'Metabolic',
      'Breathing',
      'Bones, joints and muscles',
      'Other',
      'Neurological',
    ])
  })
})
