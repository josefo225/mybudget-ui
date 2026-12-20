import { Link } from 'react-router'
import { pageTitle } from './pageTitle.ts'

/** Any address without a page, shown inside the layout (the header stays). */
export function NotFoundPage() {
  return (
    <>
      <title>{pageTitle('Page not found')}</title>
      <h1>Page not found</h1>
      <p>There is no page at this address.</p>
      <Link to="/">Go to the home page</Link>
    </>
  )
}
