import { useCallback, useEffect, useState } from 'react'
import { apiGet } from './api'
import { DocumentWorkbench } from './features/document/DocumentWorkbench'
import { Gallery } from './features/shell/Gallery'
import { StudioHeader } from './features/shell/StudioHeader'

const DOCUMENT_PATH = '/document-evidence'

function App() {
  const [path, setPath] = useState(window.location.pathname)
  const [apiReady, setApiReady] = useState<boolean | null>(null)

  useEffect(() => {
    const syncPath = () => setPath(window.location.pathname)
    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  useEffect(() => {
    let active = true
    const check = () => {
      apiGet<{ status: string }>('/api/health')
        .then(result => {
          if (active) setApiReady(result.status === 'READY')
        })
        .catch(() => {
          if (active) setApiReady(false)
        })
    }
    void check()
    const timer = window.setInterval(check, 5000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const navigate = useCallback((nextPath: string) => {
    window.history.pushState({}, '', nextPath)
    setPath(nextPath)
    window.scrollTo({ top: 0 })
  }, [])

  const isDocument = path === DOCUMENT_PATH

  return (
    <div className="theme-document min-h-screen bg-slate-2">
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <StudioHeader apiReady={apiReady} isWorkbench={isDocument} onHome={() => navigate('/')} />
      <main id="main-content">
        {isDocument ? <DocumentWorkbench /> : <Gallery workbenchPath={DOCUMENT_PATH} navigate={navigate} />}
      </main>
    </div>
  )
}

export default App
