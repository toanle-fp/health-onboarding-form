import type { ComponentType } from 'react'
import type { FieldPath } from 'react-hook-form'
import type { RegistrationFormValues, StepId } from './schema'
import { EmergencyContactStep } from './steps/EmergencyContactStep'
import { HealthStep } from './steps/HealthStep'
import { MembershipStep } from './steps/MembershipStep'
import { PersonalDetailsStep } from './steps/PersonalDetailsStep'

export interface StepDefinition {
  id: StepId
  title: string
  Component: ComponentType
  /** Fields this step owns; used to open the right step when final validation fails. */
  fields: readonly FieldPath<RegistrationFormValues>[]
}

// Placeholders until their steps are built.
const Placeholder: ComponentType = () => null

export const STEPS: readonly StepDefinition[] = [
  {
    id: 'personal',
    title: 'About you',
    Component: PersonalDetailsStep,
    fields: ['firstName', 'lastName', 'email', 'phone', 'dateOfBirth'],
  },
  {
    id: 'emergency',
    title: 'Emergency contact',
    Component: EmergencyContactStep,
    fields: ['emergencyContact.name', 'emergencyContact.relationship', 'emergencyContact.phone'],
  },
  {
    id: 'health',
    title: 'Your health',
    Component: HealthStep,
    fields: ['healthConditionIds', 'medicalClearanceAcknowledged', 'healthNotes'],
  },
  {
    id: 'membership',
    title: 'Choose a membership',
    Component: MembershipStep,
    fields: ['membershipTierId'],
  },
  { id: 'review', title: 'Review and submit', Component: Placeholder, fields: ['termsAccepted'] },
]
