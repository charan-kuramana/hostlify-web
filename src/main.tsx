import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import './styles/design-system.css'
import App from './App.tsx'
import ErrorBoundary from './components/common/ErrorBoundary'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retry only network blips and server errors, never "not found"/"forbidden"/validation errors
      retry: (count, err: any) => count < 2 && (!err?.response || err.response.status >= 500),
    },
  },
})

// After a release, an open tab may try to load a file from the previous build: reload once to pick up the new one
window.addEventListener('vite:preloadError', () => {
  try {
    if (sessionStorage.getItem('hostlify-chunk-reload')) return
    sessionStorage.setItem('hostlify-chunk-reload', '1')
  } catch { /* ignore */ }
  window.location.reload()
})
window.addEventListener('load', () => setTimeout(() => { try { sessionStorage.removeItem('hostlify-chunk-reload') } catch { /* ignore */ } }, 10_000))

// Installable app (PWA): the service worker caches the app shell for offline start and handles push notifications
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
)
