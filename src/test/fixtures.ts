import type { RegistrationFormValues } from '../features/onboarding/schema'

export const validRegistration: RegistrationFormValues = {
  firstName: 'Jane',
  lastName: 'Doe',
  email: 'jane@example.com',
  phone: '0412345678',
  dateOfBirth: '1996-05-20',
  emergencyContact: { name: 'Sam Doe', relationship: 'Partner', phone: '0298765432' },
  healthConditionIds: ['asthma'],
  medicalClearanceAcknowledged: false,
  healthNotes: '',
  membershipTierId: 'premium',
  termsAccepted: true,
}
