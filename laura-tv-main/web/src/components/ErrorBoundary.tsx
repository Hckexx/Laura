import { Component, type ReactNode } from 'react'
import { Button } from './States'

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { console.error('LauraTV UI error', error) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 max-w-sm text-sm text-muted">The page hit an unexpected error. Reloading usually fixes it.</p>
        <Button className="mt-6" onClick={() => location.reload()}>Reload</Button>
      </div>
    )
  }
}
