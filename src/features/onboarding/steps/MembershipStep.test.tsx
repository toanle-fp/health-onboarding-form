import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderStep } from '../../../test/renderStep'
import { MembershipStep } from './MembershipStep'

const tierRadios = () =>
  screen.getAllByRole('radio').filter((radio) => radio.getAttribute('name') === 'membershipTierId')

describe('MembershipStep', () => {
  it('shows the monthly memberships by default', () => {
    renderStep(<MembershipStep />, { step: 'membership' })
    expect(screen.getByRole('radio', { name: 'Monthly' })).toBeChecked()
    expect(tierRadios()).toHaveLength(3)
    expect(screen.getByRole('radio', { name: 'Basic Membership' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Premium Membership' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Elite Membership' })).toBeInTheDocument()
  })

  it('shows the annual memberships when Annual is chosen', async () => {
    const { user } = renderStep(<MembershipStep />, { step: 'membership' })
    await user.click(screen.getByRole('radio', { name: 'Annual' }))
    expect(tierRadios()).toHaveLength(2)
    expect(screen.getByRole('radio', { name: 'Basic Annual' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Premium Annual' })).toBeInTheDocument()
  })

  it('shows the price, access hours, features and the popular badge on each card', () => {
    renderStep(<MembershipStep />, { step: 'membership' })
    const premium = screen.getByRole('radio', { name: 'Premium Membership' })
    const card = premium.closest('label')
    expect(card).toHaveTextContent('Most popular')
    expect(card).toHaveTextContent('$49.99 / month')
    expect(card).toHaveTextContent('24/7')
    expect(card).toHaveTextContent('Group fitness classes')
    expect(premium).toHaveAccessibleDescription(/\$49\.99 \/ month/)
  })

  it('clears a choice from the other billing period and asks again', async () => {
    const { user, onValid } = renderStep(<MembershipStep />, { step: 'membership' })
    await user.click(screen.getByRole('radio', { name: 'Premium Membership' }))
    await user.click(screen.getByRole('radio', { name: 'Annual' }))
    expect(tierRadios().some((radio) => (radio as HTMLInputElement).checked)).toBe(false)

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Choose a membership')).toBeInTheDocument()
    expect(onValid).not.toHaveBeenCalled()
  })

  it('treats leaving the cards without a choice as "not chosen yet"', async () => {
    const { user, onValid } = renderStep(<MembershipStep />, { step: 'membership' })
    screen.getByRole('radio', { name: 'Basic Membership' }).focus()
    await user.tab()
    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('radio', { name: 'Basic Membership' })).toHaveAccessibleDescription(
      /^Choose a membership/,
    )
    expect(screen.queryByText(/expected string/)).not.toBeInTheDocument()
    expect(onValid).not.toHaveBeenCalled()

    await user.click(screen.getByRole('radio', { name: 'Premium Membership' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(onValid).toHaveBeenCalledWith(expect.objectContaining({ membershipTierId: 'premium' }))
  })

  it('focuses the first card and reads the error with it after a failed Next', async () => {
    const { user } = renderStep(<MembershipStep />, { step: 'membership' })
    await user.click(screen.getByRole('button', { name: 'Next' }))
    const basic = screen.getByRole('radio', { name: 'Basic Membership' })
    expect(basic).toHaveFocus()
    expect(basic).toHaveAccessibleDescription(/^Choose a membership.*\$29\.99 \/ month/)
  })

  it('accepts an annual membership', async () => {
    const { user, onValid } = renderStep(<MembershipStep />, { step: 'membership' })
    await user.click(screen.getByRole('radio', { name: 'Annual' }))
    await user.click(screen.getByRole('radio', { name: 'Basic Annual' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(onValid).toHaveBeenCalledTimes(1)
  })

  it('opens on the billing period of an already selected membership', () => {
    renderStep(<MembershipStep />, {
      step: 'membership',
      defaultValues: { membershipTierId: 'premium-annual' },
    })
    expect(screen.getByRole('radio', { name: 'Annual' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Premium Annual' })).toBeChecked()
  })
})
