import { useState } from 'react'
import { Icon } from '../components/Icon.tsx'
import { logout } from './userManager.ts'

/** Revokes the tokens and ends gatekeeper's session (logs out of every app). */
export function LogoutButton() {
  const [status, setStatus] = useState<'idle' | 'leaving'>('idle')

  async function handleClick() {
    setStatus('leaving')
    try {
      await logout()
    } catch (error) {
      console.error('Logout failed', error)
      setStatus('idle')
    }
  }

  return (
    <button type="button" onClick={() => void handleClick()} disabled={status === 'leaving'}>
      <Icon name="logout" />
      {/* TEMPORARY: plain English until the *API module and errors* feature adds the translations (t). */}
      Log out
    </button>
  )
}
