import { useEffect } from 'react'
import { Link, Navigate, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { NoAccessPage } from '../auth/NoAccessPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { WELCOME_PATH } from '../configuration/requireBaseCurrency.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from './pageTitle.ts'

type ErrorPageProps = {
  /** What went wrong, when the route knows better than "the page could not be shown". */
  text?: string
}

/**
 * A route's errorElement: an API error a loader threw (translated by its code, with the request
 * id) or any other error the page can't handle, with a way to try again (never an automatic
 * retry, so a failing login can't loop). Unknown addresses get NotFoundPage instead.
 */
export function ErrorPage({ text = t('error.page') }: ErrorPageProps) {
  const error = useRouteError()
  const user = useAuthUser()
  const forbidden = error instanceof ApiError && error.status === 403
  const baseCurrencyMissing = error instanceof ApiError && error.code === 'configuration.baseCurrencyMissing'

  useEffect(() => {
    if (!forbidden && !baseCurrencyMissing) {
      console.error(error)
    }
  }, [error, forbidden, baseCurrencyMissing])

  if (baseCurrencyMissing) {
    // Signup isn't finished: the user chooses the base currency first.
    return <Navigate to={WELCOME_PATH} replace />
  }
  if (forbidden) {
    // A page's loader was refused: the account has no USER role in mybudget (any more).
    return <NoAccessPage email={user?.profile.email ?? user?.profile.sub ?? ''} />
  }

  return (
    <main>
      <title>{pageTitle(t('error.title'))}</title>
      <h1>{t('error.title')}</h1>
      {error instanceof ApiError ? <ErrorMessage error={error} /> : <p>{text}</p>}
      <Link to="/">{t('error.tryAgain')}</Link>
    </main>
  )
}
