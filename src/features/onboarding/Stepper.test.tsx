import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Stepper } from './Stepper'
import { STEPS } from './steps'

/** Back on step 2 after reaching step 4: steps 1 and 3 are done, step 4 was opened but not finished. */
function renderBackOnStepTwo() {
  render(<Stepper steps={STEPS} index={1} maxVisitedIndex={3} onSelect={vi.fn()} />)
  return screen.getAllByTestId('step-marker')
}

describe('Stepper', () => {
  it('shows a tick instead of the number for steps already completed', () => {
    const markers = renderBackOnStepTwo()
    for (const done of [markers[0], markers[2]]) {
      expect(done.textContent).toBe('')
      expect(done.querySelector('svg')).not.toBeNull()
    }
  })

  it('keeps the number on the current step, the furthest step reached and later steps', () => {
    const markers = renderBackOnStepTwo()
    expect(markers[1]).toHaveTextContent('2')
    expect(markers[3]).toHaveTextContent('4')
    expect(markers[4]).toHaveTextContent('5')
  })
})
