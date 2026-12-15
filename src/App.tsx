import { OnboardingWizard } from './features/onboarding/OnboardingWizard'

function App() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Join the gym</h1>
      <OnboardingWizard />
    </main>
  )
}

export default App
