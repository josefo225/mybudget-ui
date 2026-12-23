import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { logInAs } from '../test/auth.ts'
import { mockBaseCurrencySet } from '../test/api.ts'
import { AppLayout } from './AppLayout.tsx'

async function renderLoggedInAt(path: string, appRoutes: RouteObject[] = routes) {
  await logInAs()
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const navigation = () => within(screen.getByRole('navigation', { name: 'Main' }))

beforeEach(() => {
  // The pages need a base currency (requireBaseCurrency).
  mockBaseCurrencySet()
})

describe('AppLayout', () => {
  it('links to every section', async () => {
    await renderLoggedInAt('/')
    await screen.findByRole('navigation', { name: 'Main' })

    expect(navigation().getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(navigation().getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'mybudget' })).toHaveAttribute('href', '/')
    expect(navigation().getByRole('link', { name: 'Accounts' })).toHaveAttribute('href', '/accounts')
    expect(navigation().getByRole('link', { name: 'Transactions' })).toHaveAttribute('href', '/transactions')
    expect(navigation().getByRole('link', { name: 'Recurring' })).toHaveAttribute('href', '/recurring')
    expect(navigation().getByRole('link', { name: 'Categories' })).toHaveAttribute('href', '/categories')
    expect(navigation().getByRole('link', { name: 'Budgets' })).toHaveAttribute('href', '/budgets')
    expect(navigation().getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/reports/expenses')
    expect(navigation().getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
  })

  it('navigates between sections, marking the current one', async () => {
    await renderLoggedInAt('/accounts')
    expect(await screen.findByRole('heading', { level: 1, name: 'Accounts' })).toBeInTheDocument()
    expect(navigation().getByRole('link', { name: 'Accounts' })).toHaveAttribute('aria-current', 'page')
    // Home is current only on itself, not on every page below "/".
    expect(navigation().getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')

    await userEvent.setup().click(navigation().getByRole('link', { name: 'Categories' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Categories' })).toBeInTheDocument()
    expect(navigation().getByRole('link', { name: 'Categories' })).toHaveAttribute('aria-current', 'page')
    expect(navigation().getByRole('link', { name: 'Accounts' })).not.toHaveAttribute('aria-current')
  })

  it('shows "page not found" inside the layout for an unknown address', async () => {
    await renderLoggedInAt('/no-such-page')

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  it('has a skip link to the page content', async () => {
    await renderLoggedInAt('/')

    expect(await screen.findByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })

  it('shows "loading" while the next page loads, keeping the current one', async () => {
    const pending: (() => void)[] = []
    const slowPage: RouteObject[] = [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <h1>First</h1> },
          {
            path: 'slow',
            loader: () => new Promise<null>((resolve) => pending.push(() => resolve(null))),
            element: <h1>Slow</h1>,
          },
        ],
      },
    ]
    const router = await renderLoggedInAt('/', slowPage)
    await screen.findByRole('heading', { level: 1, name: 'First' })
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('')

    void router.navigate('/slow')

    await vi.waitFor(() => expect(status).toHaveTextContent('Loading…'))
    expect(screen.getByRole('heading', { level: 1, name: 'First' })).toBeInTheDocument()
    pending.forEach((release) => release())
    expect(await screen.findByRole('heading', { level: 1, name: 'Slow' })).toBeInTheDocument()
    expect(status).toHaveTextContent('')
  })
})
