import { Component, type ErrorInfo, type ReactNode } from 'react'

const isChunkError = (e: unknown) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError/i
    .test(String((e as Error)?.message ?? e))

/**
 * Last line of defence: a crash in any page shows a friendly "reload" card instead of a blank white screen.
 * After a new release, an old tab may ask for files that no longer exist; we reload once automatically.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown }

  static getDerivedStateFromError(error: unknown) {
    return { error }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    if (isChunkError(error)) {
      try {
        if (!sessionStorage.getItem('hostlify-chunk-reload')) {
          sessionStorage.setItem('hostlify-chunk-reload', '1')
          window.location.reload()
          return
        }
      } catch { /* storage blocked: fall through to the card */ }
    }
    console.error('Page crashed', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    const updated = isChunkError(this.state.error)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-sm w-full text-center space-y-3">
          <p className="text-3xl">{updated ? '✨' : '😕'}</p>
          <h1 className="font-bold text-gray-900">{updated ? 'A new version is available' : 'Something went wrong'}</h1>
          <p className="text-sm text-gray-600">
            {updated ? 'Reload to get the latest version of Hostlify.' : 'This page hit a problem. Reloading usually fixes it; your data is safe.'}
          </p>
          <div className="flex gap-2 justify-center pt-1">
            <button onClick={() => { try { sessionStorage.removeItem('hostlify-chunk-reload') } catch { /* ignore */ } window.location.reload() }}
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">Reload</button>
            <button onClick={() => { window.location.href = '/' }}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700">Home</button>
          </div>
        </div>
      </div>
    )
  }
}
