import { LogoutButton } from './LogoutButton.tsx'

type NoAccessPageProps = {
  email: string
}

/**
 * The logged-in account has no USER role in mybudget. Only for display: the backend refuses
 * every call without it anyway (403). Never sends the user to log in again: it would loop.
 */
export function NoAccessPage({ email }: NoAccessPageProps) {
  // TEMPORARY: plain English until the *API module and errors* feature adds the translations (t).
  return (
    <main>
      <h1>No access to mybudget</h1>
      <p>
        The account {email} does not have access to mybudget yet. Ask the administrator to grant it, or log
        out and use another account.
      </p>
      <LogoutButton />
    </main>
  )
}
