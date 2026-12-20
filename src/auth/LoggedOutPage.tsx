import { useLocation } from 'react-router'
import { login } from './userManager.ts'

/** Shown when the session ended while the app was open (e.g. the token renewal failed). */
export function LoggedOutPage() {
  const location = useLocation()

  function handleLogin() {
    login(location.pathname + location.search).catch((error: unknown) => {
      console.error('Login failed', error)
    })
  }

  // TEMPORARY: plain English until the *API module and errors* feature adds the translations (t).
  return (
    <main>
      <h1>You have been logged out</h1>
      <p>Your session ended. Log in again to continue where you were.</p>
      <button type="button" onClick={handleLogin}>
        Log in
      </button>
    </main>
  )
}
