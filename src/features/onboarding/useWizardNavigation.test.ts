import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useWizardNavigation } from './useWizardNavigation'

describe('useWizardNavigation', () => {
  it('moves forward and remembers the furthest step reached', () => {
    const { result } = renderHook(() => useWizardNavigation(5))
    act(() => result.current.next())
    act(() => result.current.next())
    expect(result.current.index).toBe(2)
    expect(result.current.maxVisitedIndex).toBe(2)

    act(() => result.current.back())
    expect(result.current.index).toBe(1)
    expect(result.current.maxVisitedIndex).toBe(2)

    act(() => result.current.goTo(2))
    expect(result.current.index).toBe(2)
  })

  it('does not jump past the furthest visited step', () => {
    const { result } = renderHook(() => useWizardNavigation(5))
    act(() => result.current.next())
    act(() => result.current.goTo(4))
    expect(result.current.index).toBe(1)
  })

  it('stays inside the first and last step', () => {
    const { result } = renderHook(() => useWizardNavigation(2))
    act(() => result.current.back())
    expect(result.current.index).toBe(0)
    expect(result.current.isFirst).toBe(true)

    act(() => result.current.next())
    act(() => result.current.next())
    expect(result.current.index).toBe(1)
    expect(result.current.isLast).toBe(true)
  })

  it('can start from a saved position', () => {
    const { result } = renderHook(() => useWizardNavigation(5, { index: 3, maxVisitedIndex: 3 }))
    expect(result.current.index).toBe(3)
    act(() => result.current.goTo(1))
    expect(result.current.index).toBe(1)
    act(() => result.current.goTo(3))
    expect(result.current.index).toBe(3)
  })
})

describe('useWizardNavigation reset', () => {
  it('goes back to the first step and forgets visited steps', () => {
    const { result } = renderHook(() => useWizardNavigation(5, { index: 3, maxVisitedIndex: 3 }))
    act(() => result.current.reset())
    expect(result.current.index).toBe(0)
    expect(result.current.maxVisitedIndex).toBe(0)
  })
})
