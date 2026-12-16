import type { User } from '../../../assets/auth'
import type { RegistrationFormValues } from '../onboarding/schema'

export type AccountPrefill = Pick<RegistrationFormValues, 'firstName' | 'lastName' | 'email'>

/** The account's details as a starting point for step 1. The name is split on the first space. */
export function toPrefill(user: User): AccountPrefill {
  const name = user.name.trim()
  const firstSpace = name.indexOf(' ')
  return {
    firstName: firstSpace === -1 ? name : name.slice(0, firstSpace),
    lastName: firstSpace === -1 ? '' : name.slice(firstSpace + 1).trim(),
    email: user.email,
  }
}
