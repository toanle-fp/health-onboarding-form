import { useEffect, useRef } from 'react'
import type { RegistrationResult } from '../../api/registration'

interface SuccessScreenProps {
  result: RegistrationResult
  firstName: string
}

export function SuccessScreen({ result, firstName }: SuccessScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  // The form the member was using has gone; move focus to the outcome so it is announced.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <div className="space-y-4 rounded-card bg-white p-6 shadow-sm">
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
        Welcome, {firstName}!
      </h2>
      <p className="text-ink">
        Your registration is complete. Your reference number is{' '}
        <strong className="font-mono">{result.referenceId}</strong>.
      </p>
      {result.requiresMedicalClearance && (
        <p className="rounded-card border border-amber-300 bg-amber-50 p-4 text-ink">
          Please bring your medical clearance from your doctor to your first session.
        </p>
      )}
    </div>
  )
}
