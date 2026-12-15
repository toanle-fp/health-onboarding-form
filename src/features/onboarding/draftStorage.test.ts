import { describe, expect, it } from 'vitest'
import { validRegistration } from '../../test/fixtures'
import { clearDraft, DRAFT_KEY, loadDraft, saveDraft, type Draft } from './draftStorage'

const { termsAccepted: _ignored, ...values } = validRegistration
const draft: Draft = { version: 1, stepIndex: 2, maxVisitedIndex: 3, values }

function throwingStorage(error: Error): Storage {
  return {
    length: 0,
    clear: () => {},
    key: () => null,
    getItem: () => {
      throw error
    },
    setItem: () => {
      throw error
    },
    removeItem: () => {
      throw error
    },
  }
}

describe('draftStorage', () => {
  it('round-trips a draft', () => {
    saveDraft(sessionStorage, draft)
    expect(loadDraft(sessionStorage)).toEqual(draft)
  })

  it('never stores the terms acceptance', () => {
    saveDraft(sessionStorage, {
      ...draft,
      values: { ...values, termsAccepted: true } as Draft['values'],
    })
    expect(sessionStorage.getItem(DRAFT_KEY)).not.toContain('termsAccepted')
  })

  it('ignores and removes a draft that is not valid JSON', () => {
    sessionStorage.setItem(DRAFT_KEY, '{not json')
    expect(loadDraft(sessionStorage)).toBeNull()
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })

  it('ignores a draft from another version or with an impossible step', () => {
    for (const bad of [
      { ...draft, version: 2 },
      { ...draft, stepIndex: 99, maxVisitedIndex: 99 },
      { ...draft, stepIndex: 3, maxVisitedIndex: 1 },
      { ...draft, values: { ...values, healthConditionIds: 'asthma' } },
    ]) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(bad))
      expect(loadDraft(sessionStorage)).toBeNull()
      expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()
    }
  })

  it('returns null when nothing is saved or storage is unavailable', () => {
    expect(loadDraft(sessionStorage)).toBeNull()
    expect(loadDraft(null)).toBeNull()
    expect(loadDraft(throwingStorage(new DOMException('denied', 'SecurityError')))).toBeNull()
  })

  it('does not throw when storage is full or unavailable', () => {
    const full = throwingStorage(new DOMException('full', 'QuotaExceededError'))
    expect(() => saveDraft(full, draft)).not.toThrow()
    expect(() => clearDraft(full)).not.toThrow()
    expect(() => saveDraft(null, draft)).not.toThrow()
  })

  it('clears a saved draft', () => {
    saveDraft(sessionStorage, draft)
    clearDraft(sessionStorage)
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })
})
