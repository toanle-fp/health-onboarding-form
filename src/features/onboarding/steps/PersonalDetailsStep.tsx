import { useState } from 'react'
import { TextField } from '../../../components/form/TextField'
import { toIsoDate } from '../../../domain/age'

export function PersonalDetailsStep() {
  // Read the clock once per mount, not on every render.
  const [today] = useState(() => toIsoDate(new Date()))

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="firstName" label="First name" autoComplete="given-name" maxLength={50} />
        <TextField name="lastName" label="Last name" autoComplete="family-name" maxLength={50} />
      </div>
      <TextField name="email" label="Email" type="email" autoComplete="email" />
      <TextField
        name="phone"
        label="Phone"
        type="tel"
        autoComplete="tel"
        hint="e.g. 0412 345 678"
      />
      <TextField
        name="dateOfBirth"
        label="Date of birth"
        type="date"
        autoComplete="bday"
        max={today}
      />
    </div>
  )
}
