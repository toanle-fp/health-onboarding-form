import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { login, type User } from '../../../assets/auth'
import { FieldError } from '../../components/form/FieldError'
import { describedBy, inputClass, labelClass } from '../../components/form/fieldStyles'
import { FormAlert } from '../../components/form/FormAlert'
import { Button } from '../../components/ui/Button'
import { saveToken } from './session'

const SIGN_IN_FAILED = "We couldn't sign you in. Please try again."

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email'),
  password: z.string().min(1, 'Enter your password'),
})

type LoginValues = z.infer<typeof loginSchema>

interface LoginPageProps {
  onLogin(user: User): void
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [loginError, setLoginError] = useState<string | null>(null)
  // The alert's key: each failure mounts a new alert, which takes focus even when the message
  // is the same as last time.
  const [failedAttempts, setFailedAttempts] = useState(0)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  async function signIn({ email, password }: LoginValues) {
    setLoginError(null)
    try {
      const { token, user } = await login(email, password)
      saveToken(token)
      onLogin(user)
    } catch (error) {
      setLoginError(error instanceof Error && error.message ? error.message : SIGN_IN_FAILED)
      setFailedAttempts((count) => count + 1)
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(signIn)}
      aria-labelledby="sign-in-heading"
      className="space-y-4 rounded-card bg-white p-6 shadow-sm"
    >
      <h2 id="sign-in-heading" tabIndex={-1} className="text-xl font-semibold focus:outline-none">
        Sign in
      </h2>
      <p className="text-muted">Sign in to start your membership sign-up.</p>
      <div>
        <label htmlFor="login-email" className={labelClass}>
          Email
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          className={inputClass(Boolean(errors.email))}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={describedBy(errors.email && 'login-email-error')}
          {...register('email')}
        />
        <FieldError id="login-email-error" message={errors.email?.message} />
      </div>
      <div>
        <label htmlFor="login-password" className={labelClass}>
          Password
        </label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          className={inputClass(Boolean(errors.password))}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={describedBy(errors.password && 'login-password-error')}
          {...register('password')}
        />
        <FieldError id="login-password-error" message={errors.password?.message} />
      </div>
      {loginError && <FormAlert key={failedAttempts}>{loginError}</FormAlert>}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}
