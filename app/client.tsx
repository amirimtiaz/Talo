'use client'
import { useEffect } from 'react'
export default function Client({
  mode,
  source,
  name,
  login,
  logout,
}: {
  mode: 'account' | 'device'
  source: 'hosted' | 'local'
  name: string
  login?: string
  logout?: string
}) {
  useEffect(() => {
    const script = document.createElement('script')
    script.src = '/talo/lab.js?v=11'
    script.type = 'module'
    script.onerror = () => {
      const root = document.getElementById('root')
      if (root) root.textContent = 'Talo could not load. Check your connection and refresh.'
    }
    document.body.appendChild(script)
    return () => {
      script.remove()
    }
  }, [])
  return (
    <div
      id="root"
      data-mode={mode}
      data-source={source}
      data-name={name}
      data-login={login}
      data-logout={logout}
    >
      <div style={{ padding: 32, fontFamily: 'system-ui', color: '#4b4b8f' }}>Opening Talo…</div>
    </div>
  )
}
