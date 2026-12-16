import type { User } from '../../../assets/auth'
import type { RegistrationPrefill } from '../onboarding/schema'

/** The account's details as a starting point for step 1. The name is split on the first space. */
export function toPrefill(user: User): RegistrationPrefill {
  const name = user.name.trim()
  const firstSpace = name.indexOf(' ')
  return {
    firstName: firstSpace === -1 ? name : name.slice(0, firstSpace),
    lastName: firstSpace === -1 ? '' : name.slice(firstSpace + 1).trim(),
    email: user.email,
  }
}
