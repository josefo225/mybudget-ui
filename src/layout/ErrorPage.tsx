import { Link, useRouteError } from 'react-router'
import { pageTitle } from './pageTitle.ts'

type ErrorPageProps = {
  text?: string
}

/**
 * A route's errorElement: what went wrong and a way to try again (never an automatic retry, so
 * a failing login can't loop). TEMPORARY: the *API module and errors* feature replaces it with
 * gatekeeper-ui's ErrorPage (translated by code, with the error id).
 */
export function ErrorPage({ text = 'The page could not be shown. Try again.' }: ErrorPageProps) {
  const error = useRouteError()
  console.error('Route error', error)

  return (
    <main>
      <title>{pageTitle('Something went wrong')}</title>
      <h1>Something went wrong</h1>
      <p>{text}</p>
      <Link to="/">Try again</Link>
    </main>
  )
}
