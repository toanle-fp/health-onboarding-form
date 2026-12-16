import { useEffect, useRef, type ReactNode } from 'react'

interface FormAlertProps {
  children: ReactNode
}

/**
 * A form-level error, such as a failed sign-in or registration. It takes focus when it appears:
 * the button that was pressed is disabled while the request runs, so focus would otherwise fall
 * back to the page and the next Tab would start from the top.
 */
export function FormAlert({ children }: FormAlertProps) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    ref.current?.focus()
  }, [])

  return (
    <p
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="rounded-card border border-danger bg-danger/5 p-4 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
    >
      {children}
    </p>
  )
}
