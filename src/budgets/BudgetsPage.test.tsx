import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { formatAmount } from '../money/format.ts'
import { routes } from '../routes.tsx'
import { asShown, baseCurrencySetting, currencies, emptyPage, mockApiRequests } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { testBudget } from '../test/budgets.ts'
import type { Budget } from './types.ts'

const crc = currencies[0]

/** A fake backend that lists these budgets. */
function mockBackend(budgets: Budget[]) {
  return mockApiRequests(({ url }) => {
    if (url.pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (url.pathname.endsWith('/currencies')) return currencies
    if (url.pathname.endsWith('/budgets')) {
      return budgets.length > 0
        ? { content: budgets, page: { size: 20, number: 0, totalElements: budgets.length, totalPages: 1 } }
        : emptyPage
    }
    return {}
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const budgetRequests = (requests: ReturnType<typeof mockBackend>) =>
  requests.filter(({ url }) => url.pathname.endsWith('/budgets'))

describe('budgets page', () => {
  it('lists the open budgets with their period, planned totals and status', async () => {
    const requests = mockBackend([testBudget(), testBudget({ id: 2, name: 'Trips', period: 'YEARLY' })])

    await renderAt('/budgets')

    const table = await screen.findByRole('table', { name: 'Budgets' })
    const rows = within(table).getAllByRole('row')
    expect(within(rows[1]).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/budgets/1')
    expect(rows[1]).toHaveTextContent('Monthly')
    expect(rows[1]).toHaveTextContent(asShown(formatAmount('0.0000', crc)))
    expect(rows[1]).toHaveTextContent(asShown(formatAmount('650.0000', crc)))
    expect(rows[1]).toHaveTextContent(asShown(formatAmount('-650.0000', crc)))
    expect(rows[1]).toHaveTextContent('Open')
    expect(within(rows[1]).getByRole('link', { name: 'Edit Home' })).toHaveAttribute(
      'href',
      '/budgets/1/edit',
    )
    expect(rows[2]).toHaveTextContent('Yearly')
    expect(screen.getByText('Amounts in CRC, your base currency.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New budget' })).toHaveAttribute('href', '/budgets/new')
    expect(budgetRequests(requests)[0].url.searchParams.toString()).toBe('active=true')
  })

  it('invites to create the first budget', async () => {
    mockBackend([])

    await renderAt('/budgets')

    expect(await screen.findByText(/No budgets yet/)).toBeInTheDocument()
  })

  it('filters by status at once, with its own empty message', async () => {
    const requests = mockBackend([])
    const user = userEvent.setup()
    const router = await renderAt('/budgets')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Status' }), 'any')

    await vi.waitFor(() => expect(router.state.location.search).toBe('?name=&active=any'))
    expect(await screen.findByText('No budgets match these filters.')).toBeInTheDocument()
    expect(budgetRequests(requests).at(-1)?.url.searchParams.has('active')).toBe(false)
  })
})
