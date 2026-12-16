import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clickNext, fillPersonalDetails, stepHeading } from '../../test/wizard'
import { DRAFT_KEY } from './draftStorage'
import { OnboardingWizard } from './OnboardingWizard'

function setup() {
  const user = userEvent.setup()
  const view = render(<OnboardingWizard />)
  return { user, ...view }
}

const storedDraft = () => JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null')

afterEach(() => {
  vi.restoreAllMocks()
})

describe('OnboardingWizard draft', () => {
  it('restores the step and values after a refresh, including a half-finished step', async () => {
    const { user, unmount } = setup()
    await fillPersonalDetails(user)
    await clickNext(user)
    await user.type(screen.getByLabelText('Name'), 'Sam')
    unmount()

    setup()
    expect(stepHeading()).toHaveTextContent('Emergency contact')
    expect(screen.getByLabelText('Name')).toHaveValue('Sam')
    expect(screen.getByRole('status')).toHaveTextContent(
      "We've restored your progress from earlier in this tab.",
    )
    expect(screen.queryByText(/^Enter /)).not.toBeInTheDocument()
    expect(document.body).toHaveFocus()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByLabelText('First name')).toHaveValue('Jane')
    expect(screen.getByLabelText('Date of birth')).toHaveValue('1996-05-20')
  })

  it('restores what was saved on pagehide, as a real refresh does (no unmount)', async () => {
    const { user } = setup()
    await user.type(screen.getByLabelText('First name'), 'Jane')
    act(() => {
      fireEvent(window, new Event('pagehide'))
    })

    const secondTab = document.createElement('div')
    document.body.append(secondTab)
    render(<OnboardingWizard />, { container: secondTab })
    // Two wizards share ids in one document, so look the input up by name inside the second one.
    expect(secondTab.querySelector('input[name="firstName"]')).toHaveValue('Jane')
  })

  it('moves focus to the step heading when the restored notice is dismissed', async () => {
    const first = setup()
    await first.user.type(screen.getByLabelText('First name'), 'Jane')
    first.unmount()

    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(stepHeading()).toHaveFocus()
  })

  it('saves the last keystrokes when the page is hidden, without waiting for the debounce', async () => {
    const { user } = setup()
    await user.type(screen.getByLabelText('First name'), 'Sa')
    act(() => {
      fireEvent(window, new Event('pagehide'))
    })
    expect(storedDraft().values.firstName).toBe('Sa')
  })

  it('does not save an untouched form', () => {
    const { unmount } = setup()
    act(() => {
      fireEvent(window, new Event('pagehide'))
    })
    unmount()
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()
    setup()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('starts fresh when the saved draft is corrupted', () => {
    sessionStorage.setItem(DRAFT_KEY, '{not json')
    setup()
    expect(stepHeading()).toHaveTextContent('About you')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('hides the restored notice when dismissed', async () => {
    const first = setup()
    await first.user.type(screen.getByLabelText('First name'), 'Jane')
    first.unmount()

    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('Start over clears everything after confirmation', async () => {
    const first = setup()
    await fillPersonalDetails(first.user)
    await clickNext(first.user)
    first.unmount()

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { user, unmount } = setup()
    await user.click(screen.getByRole('button', { name: 'Start over' }))

    expect(window.confirm).toHaveBeenCalledWith(
      'Clear everything you have entered and start again?',
    )
    expect(stepHeading()).toHaveTextContent('About you')
    expect(screen.getByLabelText('First name')).toHaveValue('')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Emergency contact/ })).not.toBeInTheDocument()
    unmount()
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })

  it('Start over does nothing when not confirmed', async () => {
    const first = setup()
    await fillPersonalDetails(first.user)
    await clickNext(first.user)
    first.unmount()

    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start over' }))
    expect(stepHeading()).toHaveTextContent('Emergency contact')
    expect(storedDraft().values.firstName).toBe('Jane')
  })
})
