import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="card mt-10 space-y-3">
        <h1 className="font-display text-xl font-bold">Algo ha fallado 😕</h1>
        <p className="text-sm text-stone-500">Recarga la página. Si sigue pasando, envía este mensaje a quien organiza:</p>
        <pre className="whitespace-pre-wrap rounded-lg bg-stone-100 p-3 text-xs text-berry-700 dark:bg-stone-800">{String(this.state.error?.message || this.state.error)}</pre>
        <button className="btn-primary" onClick={() => (window.location.hash = '#/', window.location.reload())}>Volver al inicio</button>
      </div>
    )
  }
}
