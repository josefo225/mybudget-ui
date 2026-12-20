import { useLocation } from 'react-router'
import { login } from './userManager.ts'
import { t } from '../i18n/t.ts'

/** Shown when the session ended while the app was open (e.g. the token renewal failed). */
export function LoggedOutPage() {
  const location = useLocation()

  function handleLogin() {
    login(location.pathname + location.search).catch((error: unknown) => {
      console.error('Login failed', error)
    })
  }

  return (
    <main>
      <h1>{t('auth.loggedOut.title')}</h1>
      <p>{t('auth.loggedOut.text')}</p>
      <button type="button" onClick={handleLogin}>
        {t('auth.login')}
      </button>
    </main>
  )
}
