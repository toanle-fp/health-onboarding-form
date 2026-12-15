import type { ComponentType } from 'react'
import type { FieldPath } from 'react-hook-form'
import type { RegistrationFormValues, StepId } from './schema'
import { STEP_TITLES } from './stepTitles'
import { EmergencyContactStep } from './steps/EmergencyContactStep'
import { HealthStep } from './steps/HealthStep'
import { MembershipStep } from './steps/MembershipStep'
import { PersonalDetailsStep } from './steps/PersonalDetailsStep'
import { ReviewStep } from './steps/ReviewStep'

export interface StepComponentProps {
  /** Opens an earlier step; only the Review step uses it. */
  onEdit(step: StepId): void
}

export interface StepDefinition {
  id: StepId
  title: string
  Component: ComponentType<StepComponentProps>
  /** Fields this step owns; used to open the right step when final validation fails. */
  fields: readonly FieldPath<RegistrationFormValues>[]
}

export const STEPS: readonly StepDefinition[] = [
  {
    id: 'personal',
    title: STEP_TITLES.personal,
    Component: PersonalDetailsStep,
    fields: ['firstName', 'lastName', 'email', 'phone', 'dateOfBirth'],
  },
  {
    id: 'emergency',
    title: STEP_TITLES.emergency,
    Component: EmergencyContactStep,
    fields: ['emergencyContact.name', 'emergencyContact.relationship', 'emergencyContact.phone'],
  },
  {
    id: 'health',
    title: STEP_TITLES.health,
    Component: HealthStep,
    fields: ['healthConditionIds', 'medicalClearanceAcknowledged', 'healthNotes'],
  },
  {
    id: 'membership',
    title: STEP_TITLES.membership,
    Component: MembershipStep,
    fields: ['membershipTierId'],
  },
  {
    id: 'review',
    title: STEP_TITLES.review,
    Component: ReviewStep,
    fields: ['termsAccepted'],
  },
]
