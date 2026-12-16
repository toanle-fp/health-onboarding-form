import type { StepId } from './schema'

/** Kept apart from steps.ts so the Review step can name the other steps without a circular import. */
export const STEP_TITLES: Record<StepId, string> = {
  personal: 'About you',
  emergency: 'Emergency contact',
  health: 'Your health',
  membership: 'Choose a membership',
  review: 'Review and submit',
}
