import { screen, waitFor } from '@testing-library/react'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login, type User } from '../../../assets/auth'
import { LoginPage } from './LoginPage'

vi.mock('../../../assets/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../assets/auth')>()
  return { ...actual, login: vi.fn() }
})

const mockedLogin = vi.mocked(login)
const USER: User = {
  id: 'user-123',
  email: 'jane@example.com',
  name: 'Jane Doe',
  membershipType: 'premium',
  memberSince: '2024-01-15',
}

function renderLogin() {
  const onLogin = vi.fn()
  const user = userEvent.setup()
  render(<LoginPage onLogin={onLogin} />)
  return { user, onLogin }
}

async function signIn(user: ReturnType<typeof userEvent.setup>, password = 'secret') {
  await user.type(screen.getByLabelText('Email'), 'jane@example.com')
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: /Sign in|Signing in/ }))
}

describe('LoginPage', () => {
  beforeEach(() => {
    mockedLogin.mockReset()
  })

  it('asks for both fields and does not call login when they are empty', async () => {
    const { user } = renderLogin()
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter your email')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password')
    expect(screen.getByLabelText('Email')).toHaveFocus()
    expect(mockedLogin).not.toHaveBeenCalled()
  })

  it('shows the error from a failed login', async () => {
    mockedLogin.mockRejectedValue(new Error('Invalid credentials'))
    const { user, onLogin } = renderLogin()
    await signIn(user, 'error')
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials')
    expect(onLogin).not.toHaveBeenCalled()
    expect(localStorage.getItem('auth_token')).toBeNull()
  })

  it('moves focus to the sign-in error', async () => {
    mockedLogin.mockRejectedValue(new Error('Invalid credentials'))
    const { user } = renderLogin()
    await signIn(user, 'error')
    expect(await screen.findByRole('alert')).toHaveFocus()
  })

  it('moves focus to the sign-in error again when another attempt fails the same way', async () => {
    mockedLogin.mockRejectedValue(new Error('Invalid credentials'))
    const { user } = renderLogin()
    await signIn(user, 'error')
    expect(await screen.findByRole('alert')).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    await waitFor(() => expect(mockedLogin).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus())
  })

  it('disables the button while signing in', async () => {
    mockedLogin.mockReturnValue(new Promise(() => {}))
    const { user } = renderLogin()
    await signIn(user)
    const button = screen.getByRole('button', { name: 'Signing in…' })
    expect(button).toBeDisabled()
    expect(mockedLogin).toHaveBeenCalledTimes(1)
  })

  it('stores the token and hands over the user', async () => {
    mockedLogin.mockResolvedValue({ token: 'header.payload.sig', user: USER })
    const { user, onLogin } = renderLogin()
    await signIn(user)
    expect(mockedLogin).toHaveBeenCalledWith('jane@example.com', 'secret')
    expect(onLogin).toHaveBeenCalledWith(USER)
    expect(localStorage.getItem('auth_token')).toBe('header.payload.sig')
  })
})
