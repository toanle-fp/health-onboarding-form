import { z } from 'zod'
import healthConditionsJson from '../../assets/health-conditions.json'
import membershipTiersJson from '../../assets/membership-tiers.json'

const membershipTierSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  billingPeriod: z.enum(['month', 'year']),
  features: z.array(z.string()),
  accessHours: z.string(),
  popular: z.boolean().optional(),
})

const healthConditionSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  requiresMedicalClearance: z.boolean(),
})

export type MembershipTier = z.infer<typeof membershipTierSchema>
export type HealthCondition = z.infer<typeof healthConditionSchema>

// Parsed once at start-up so a malformed asset fails loudly instead of rendering broken cards.
export const MEMBERSHIP_TIERS: readonly MembershipTier[] = z
  .array(membershipTierSchema)
  .parse(membershipTiersJson)

export const HEALTH_CONDITIONS: readonly HealthCondition[] = z
  .array(healthConditionSchema)
  .parse(healthConditionsJson)

export const NONE_CONDITION_ID = 'none'

export function findTier(id: string): MembershipTier | undefined {
  return MEMBERSHIP_TIERS.find((tier) => tier.id === id)
}

const audFormatter = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' })

export function formatPrice(tier: MembershipTier): string {
  return `${audFormatter.format(tier.price)} / ${tier.billingPeriod}`
}
