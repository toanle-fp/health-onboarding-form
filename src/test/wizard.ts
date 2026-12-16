import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

export async function fillPersonalDetails(user: UserEvent) {
  await user.type(screen.getByLabelText('First name'), 'Jane')
  await user.type(screen.getByLabelText('Last name'), 'Doe')
  await user.type(screen.getByLabelText('Email'), 'jane@example.com')
  await user.type(screen.getByLabelText('Phone'), '0412 345 678')
  await user.type(screen.getByLabelText('Date of birth'), '1996-05-20')
}

export async function fillEmergencyContact(user: UserEvent) {
  await user.type(screen.getByLabelText('Name'), 'Sam Doe')
  await user.selectOptions(screen.getByLabelText('Relationship'), 'Partner')
  await user.type(screen.getByLabelText('Phone'), '02 9876 5432')
}

export async function clickNext(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Next' }))
}

export const stepHeading = () => screen.getByRole('heading', { level: 2 })
