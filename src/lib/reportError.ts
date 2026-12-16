/**
 * The one place errors leave the app. Swap the body for a real service (e.g. Sentry) later.
 * Never pass form values here: they include health information.
 */
export function reportError(error: unknown, context?: Record<string, unknown>): void {
  console.error(error, context)
}
