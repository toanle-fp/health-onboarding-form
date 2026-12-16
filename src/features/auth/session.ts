import { z } from 'zod'
import { getCurrentUser, type User } from '../../../assets/auth'

/** The key assets/auth.ts getCurrentUser() reads. */
export const AUTH_TOKEN_KEY = 'auth_token'

// Only the fields the app reads. A token from another app on the same origin, or an older
// shape, must not crash the page on every load.
const storedUserSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  email: z.string(),
})

export function saveToken(token: string): void {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token)
  } catch {
    // Storage blocked: the member stays signed in for this page view only.
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    // Storage blocked: there is no token to remove.
  }
}

/** The signed-in user, or null. A token that does not hold a usable user is removed. */
export function readSignedInUser(): User | null {
  let user: unknown
  try {
    user = getCurrentUser()
  } catch {
    user = null
  }
  if (user === null) return null
  if (!storedUserSchema.safeParse(user).success) {
    clearToken()
    return null
  }
  return user as User
}
