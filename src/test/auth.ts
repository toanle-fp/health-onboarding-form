import type { User } from '../../assets/auth'

export const TEST_USER: User = {
  id: 'user-123',
  email: 'jane@example.com',
  name: 'Jane Doe',
  membershipType: 'premium',
  memberSince: '2024-01-15',
}

/** A token in the same shape as assets/auth.ts creates, so getCurrentUser() returns `user`. */
export function makeToken(user: User = TEST_USER): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ user, exp: Date.now() + 3600000 }))
  return `${header}.${payload}.mock-signature`
}

export function seedAuthToken(user: User = TEST_USER) {
  localStorage.setItem('auth_token', makeToken(user))
}
