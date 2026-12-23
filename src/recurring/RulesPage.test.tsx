import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { formatFlowAmount } from '../money/format.ts'
import { routes } from '../routes.tsx'
import { asShown, currencies } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { mockRecurringBackend, rent, subscription } from '../test/recurring.ts'

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

describe('recurring transactions page', () => {
  it('lists the open rules with their next date, or finished', async () => {
    const requests = mockRecurringBackend({ rules: [rent(), subscription({ nextDate: null })] })

    await renderAt('/recurring/rules')

    const table = await screen.findByRole('table', { name: 'Recurring transactions' })
    const [, first, second] = within(table).getAllByRole('row')
    expect(within(first).getByRole('link', { name: 'Rent' })).toHaveAttribute('href', '/recurring/rules/3')
    expect(first).toHaveTextContent('Bank')
    expect(first).toHaveTextContent('Home')
    expect(first).toHaveTextContent('Monthly')
    expect(first).toHaveTextContent(asShown(formatFlowAmount('250000.0000', 'OUTFLOW', currencies[0])))
    expect(first).toHaveTextContent('01/12/26')
    expect(first).toHaveTextContent('Open')
    expect(second).toHaveTextContent('Finished')
    expect(screen.getByRole('link', { name: 'New recurring transaction' })).toHaveAttribute(
      'href',
      '/recurring/rules/new',
    )
    expect(
      requests
        .find(({ url }) => url.pathname.endsWith('/recurring-transactions'))
        ?.url.searchParams.toString(),
    ).toBe('active=true')
  })

  it('filters by account at once', async () => {
    const requests = mockRecurringBackend()
    const user = userEvent.setup()
    const router = await renderAt('/recurring/rules')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Account' }), '2')

    await vi.waitFor(() => expect(router.state.location.search).toContain('accountId=2'))
    await vi.waitFor(() =>
      expect(
        requests
          .filter(({ url }) => url.pathname.endsWith('/recurring-transactions'))
          .at(-1)
          ?.url.searchParams.get('accountId'),
      ).toBe('2'),
    )
  })

  it('invites to create the first rule', async () => {
    mockRecurringBackend({ rules: [] })

    await renderAt('/recurring/rules')

    expect(await screen.findByText(/No recurring transactions yet/)).toBeInTheDocument()
  })
})
