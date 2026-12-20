import { pageTitle } from './pageTitle.ts'

/** TEMPORARY: the landing page until the accounts list replaces it (see routes.tsx). */
export function HomePage() {
  return (
    <main>
      <title>{pageTitle('Home')}</title>
      <h1>mybudget</h1>
      <p>Your personal budget. The pages come with the next features.</p>
    </main>
  )
}
