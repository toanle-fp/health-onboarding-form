import { useEffect, useRef, useState } from 'react'
import { logout, type User } from '../assets/auth'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Button } from './components/ui/Button'
import { LoginPage } from './features/auth/LoginPage'
import { toPrefill } from './features/auth/prefill'
import { clearToken, readSignedInUser } from './features/auth/session'
import { clearDraft, getSessionStorage, loadDraft } from './features/onboarding/draftStorage'
import { OnboardingWizard } from './features/onboarding/OnboardingWizard'

const LOG_OUT_CONFIRMATION = 'Log out? Your answers in this form will be cleared.'

function clearSavedDraft() {
  clearDraft(getSessionStorage())
}

function App() {
  const [user, setUser] = useState<User | null>(readSignedInUser)
  // Log out must wait for a registration in flight, or the member never sees its outcome.
  const [submitting, setSubmitting] = useState(false)

  // The draft belongs to the signed-in member. This runs after the wizard has unmounted
  // (its unmount saves the draft one last time), so nothing is left behind after Log out.
  useEffect(() => {
    if (!user) clearSavedDraft()
  }, [user])

  // The control that was focused (Sign in or Log out) has gone; move focus to the new screen's
  // heading so keyboard and screen-reader users know where they are. Not on the first render.
  const previousUserRef = useRef(user)
  useEffect(() => {
    if (previousUserRef.current === user) return
    previousUserRef.current = user
    document.getElementById(user ? 'step-heading' : 'sign-in-heading')?.focus()
  }, [user])

  function handleLogout() {
    const hasAnswers = loadDraft(getSessionStorage()) !== null
    if (hasAnswers && !window.confirm(LOG_OUT_CONFIRMATION)) return
    logout()
    clearToken()
    setUser(null)
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Join the gym</h1>
        {user && (
          <Button
            variant="secondary"
            onClick={handleLogout}
            disabled={submitting}
            className="px-3 py-1 text-sm"
          >
            Log out
          </Button>
        )}
      </div>
      {user ? (
        // Runs onReset after the crashed wizard has unmounted (and flushed its draft), so the
        // fresh wizard starts empty and a draft that keeps crashing cannot trap the member.
        <ErrorBoundary onReset={clearSavedDraft}>
          <OnboardingWizard prefill={toPrefill(user)} onSubmittingChange={setSubmitting} />
        </ErrorBoundary>
      ) : (
        <LoginPage onLogin={setUser} />
      )}
    </main>
  )
}

export default App
