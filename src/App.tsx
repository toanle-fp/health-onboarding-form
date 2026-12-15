import { ErrorBoundary } from './components/ErrorBoundary'
import { clearDraft, getSessionStorage } from './features/onboarding/draftStorage'
import { OnboardingWizard } from './features/onboarding/OnboardingWizard'

// Runs after the crashed wizard has unmounted (and flushed its draft), so the fresh wizard
// starts empty and a draft that keeps crashing the page cannot trap the member in a loop.
function clearCrashedDraft() {
  clearDraft(getSessionStorage())
}

function App() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Join the gym</h1>
      <ErrorBoundary onReset={clearCrashedDraft}>
        <OnboardingWizard />
      </ErrorBoundary>
    </main>
  )
}

export default App
