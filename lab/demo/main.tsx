import React from 'react'
import { createRoot } from 'react-dom/client'
import { TaloApp, type Identity } from '../src'
const root = document.getElementById('root')!
const { mode, name, login, logout, source, storageId } = root.dataset
const identity: Identity = {
  name: name || '',
  signedIn: mode === 'account',
  source: source === 'google' ? 'google' : source === 'hosted' ? 'hosted' : 'local',
  login,
  logout,
  storageId,
}
createRoot(root).render(<TaloApp identity={identity} />)
