import { SelectField } from '../../../components/form/SelectField'
import { TextField } from '../../../components/form/TextField'
import { RELATIONSHIPS } from '../schema'

export function EmergencyContactStep() {
  return (
    <div className="space-y-4">
      <p className="text-muted">Who should we call if something happens while you train?</p>
      <TextField name="emergencyContact.name" label="Name" autoComplete="off" maxLength={100} />
      <SelectField
        name="emergencyContact.relationship"
        label="Relationship"
        options={RELATIONSHIPS}
        placeholder="Choose a relationship"
      />
      <TextField
        name="emergencyContact.phone"
        label="Phone"
        type="tel"
        autoComplete="off"
        hint="Must be different from your own number"
      />
    </div>
  )
}
