import { act, fireEvent, renderHook } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DRAFT_KEY } from './draftStorage'
import { EMPTY_REGISTRATION, type RegistrationData, type RegistrationFormValues } from './schema'
import { useDraftPersistence } from './useDraftPersistence'

function setup(initialIndex = 0) {
  return renderHook(
    ({ index }: { index: number }) => {
      const form = useForm<RegistrationFormValues, unknown, RegistrationData>({
        defaultValues: EMPTY_REGISTRATION,
      })
      const draft = useDraftPersistence(form, { index, maxVisitedIndex: index })
      return { form, draft }
    },
    { initialProps: { index: initialIndex } },
  )
}

const stored = () => JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null')

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useDraftPersistence', () => {
  it('saves a change after 300 ms, not before', () => {
    const { result } = setup()
    act(() => result.current.form.setValue('firstName', 'Jane'))

    act(() => vi.advanceTimersByTime(299))
    expect(stored()).toBeNull()
    act(() => vi.advanceTimersByTime(1))
    expect(stored().values.firstName).toBe('Jane')
  })

  it('saves at once when the step changes', () => {
    const { result, rerender } = setup()
    act(() => result.current.form.setValue('firstName', 'Jane'))
    rerender({ index: 1 })

    expect(stored()).toMatchObject({
      stepIndex: 1,
      maxVisitedIndex: 1,
      values: { firstName: 'Jane' },
    })
  })

  it('saves at once on pagehide', () => {
    const { result } = setup()
    act(() => result.current.form.setValue('firstName', 'Ja'))
    act(() => {
      fireEvent(window, new Event('pagehide'))
    })
    expect(stored().values.firstName).toBe('Ja')
  })

  it('discard() clears the draft and stops every later save', () => {
    const { result, unmount } = setup(1)
    act(() => result.current.form.setValue('firstName', 'Jane'))
    act(() => result.current.draft.flush())
    expect(stored()).not.toBeNull()

    act(() => result.current.form.setValue('firstName', 'Janet'))
    act(() => result.current.draft.discard())
    expect(stored()).toBeNull()

    act(() => vi.advanceTimersByTime(1000))
    act(() => {
      fireEvent(window, new Event('pagehide'))
    })
    unmount()
    expect(stored()).toBeNull()
  })

  it('leaves no timer running after unmount', () => {
    const { result, unmount } = setup(1)
    act(() => result.current.form.setValue('firstName', 'Jane'))
    unmount()
    sessionStorage.clear()

    act(() => vi.advanceTimersByTime(1000))
    expect(stored()).toBeNull()
  })
})
