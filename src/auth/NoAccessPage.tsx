import { LogoutButton } from './LogoutButton.tsx'
import { t } from '../i18n/t.ts'

type NoAccessPageProps = {
  email: string
}

/**
 * The logged-in account has no USER role in mybudget. Only for display: the backend refuses
 * every call without it anyway (403). Never sends the user to log in again: it would loop.
 */
export function NoAccessPage({ email }: NoAccessPageProps) {
  return (
    <main>
      <h1>{t('auth.noAccess.title')}</h1>
      <p>{t('auth.noAccess.text', { email })}</p>
      <LogoutButton />
    </main>
  )
}
