import { describe, expect, it } from 'vitest'
import { findTier, formatPrice, HEALTH_CONDITIONS, MEMBERSHIP_TIERS } from './catalog'

describe('catalog', () => {
  it('loads every membership tier and health condition from the assets', () => {
    expect(MEMBERSHIP_TIERS).toHaveLength(5)
    expect(HEALTH_CONDITIONS).toHaveLength(13)
  })

  it('finds a tier by id', () => {
    expect(findTier('premium')?.name).toBe('Premium Membership')
    expect(findTier('gold')).toBeUndefined()
  })

  it('formats monthly and yearly prices in AUD', () => {
    expect(formatPrice(findTier('premium')!)).toBe('$49.99 / month')
    expect(formatPrice(findTier('basic-annual')!)).toBe('$299.99 / year')
  })
})
