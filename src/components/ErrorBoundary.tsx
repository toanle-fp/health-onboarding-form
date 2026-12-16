import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '../lib/reportError'
import { Button } from './ui/Button'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Runs before the children render again, e.g. to clear the state that caused the crash. */
  onReset?(): void
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, { componentStack: info.componentStack })
  }

  handleReset = () => {
    this.props.onReset?.()
    this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div role="alert" className="space-y-4 rounded-card border border-danger bg-white p-6">
        <h2 className="text-xl font-semibold text-ink">Something went wrong</h2>
        <p className="text-ink">Sorry, something went wrong on our side. You can start again.</p>
        <Button onClick={this.handleReset}>Start over</Button>
      </div>
    )
  }
}
