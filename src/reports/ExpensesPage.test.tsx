import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { formatAmount, todayIso } from '../money/format.ts'
import { routes } from '../routes.tsx'
import {
  asShown,
  baseCurrencySetting,
  currencies,
  jsonResponse,
  mockApiRequests,
  type ApiRequest,
} from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { testAccounts } from '../test/recurring.ts'
import type { ExpensesReport } from './types.ts'

const [crc, , usd] = currencies

/** Food › Restaurants, Home (closed) and a "No category" row, in CRC. */
function testReport(fields: Partial<ExpensesReport> = {}): ExpensesReport {
  return {
    dateFrom: '2026-12-01',
    dateTo: '2026-12-31',
    currency: crc,
    total: '143.00',
    uncategorized: '7.00',
    categories: [
      {
        id: 1,
        name: 'Food',
        active: true,
        spent: '136.00',
        children: [{ id: 2, name: 'Restaurants', active: true, spent: '35.00', children: [] }],
      },
      { id: 3, name: 'Home', active: false, spent: '-0.50', children: [] },
    ],
    ...fields,
  }
}

/** A fake backend that answers the report with what `report` gives for the request. */
function mockBackend(
  report: (request: ApiRequest) => unknown = ({ url }) =>
    testReport({
      dateFrom: url.searchParams.get('dateFrom') ?? '',
      dateTo: url.searchParams.get('dateTo') ?? '',
    }),
) {
  return mockApiRequests((request) => {
    const { pathname } = request.url
    if (pathname.endsWith('/reports/expenses-by-category')) return report(request)
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/accounts')) {
      const accounts = [...testAccounts, { ...testAccounts[0], id: 5, name: 'Old card', active: false }]
      return { content: accounts, page: { size: 100, number: 0, totalElements: 3, totalPages: 1 } }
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

const reportRequests = (requests: ApiRequest[]) =>
  requests.filter(({ url }) => url.pathname.endsWith('/reports/expenses-by-category'))
const shown = (amount: string, currency = crc) => asShown(formatAmount(amount, currency))

describe('expenses by category page', () => {
  it('shows this month so far by default: the tree as the backend gives it, no category and the total', async () => {
    const requests = mockBackend()

    await renderAt('/reports/expenses')

    const table = await screen.findByRole('table', { name: 'Expenses by category' })
    const today = todayIso()
    expect(reportRequests(requests)[0].url.searchParams.toString()).toBe(
      `dateFrom=${today.slice(0, 8)}01&dateTo=${today}&includeProjected=false&includeInactive=false`,
    )
    expect(screen.getByLabelText('From')).toHaveValue(`${today.slice(0, 8)}01`)
    expect(screen.getByLabelText('To')).toHaveValue(today)
    expect(screen.getByText(/Amounts in CRC, all open accounts/)).toBeInTheDocument()

    const [, food, restaurants, home, none, total] = within(table).getAllByRole('row')
    expect(food).toHaveTextContent(shown('136.00'))
    expect(restaurants).toHaveTextContent(shown('35.00'))
    expect(within(restaurants).getByRole('rowheader').className).toMatch(/level2/)
    expect(home).toHaveTextContent('Home (closed)')
    expect(home).toHaveTextContent(shown('-0.50'))
    expect(none).toHaveTextContent('No category')
    expect(none).toHaveTextContent(shown('7.00'))
    expect(total).toHaveTextContent('Total')
    expect(total).toHaveTextContent(shown('143.00'))
  })

  it('links each category to its transactions with the same dates and account', async () => {
    mockBackend()

    await renderAt('/reports/expenses?dateFrom=2026-12-01&dateTo=2026-12-31&accountId=1')

    expect(await screen.findByRole('link', { name: 'Restaurants' })).toHaveAttribute(
      'href',
      '/transactions?categoryId=2&dateFrom=2026-12-01&dateTo=2026-12-31&accountId=1',
    )
    expect(screen.getByRole('link', { name: 'No category' })).toHaveAttribute(
      'href',
      '/transactions?uncategorized=true&dateFrom=2026-12-01&dateTo=2026-12-31&accountId=1',
    )
  })

  it("filters by account at once, in that account's currency", async () => {
    const requests = mockBackend(({ url }) =>
      url.searchParams.get('accountId') === '2'
        ? testReport({ currency: usd, total: '20.00', uncategorized: null, categories: [] })
        : testReport(),
    )
    const user = userEvent.setup()
    await renderAt('/reports/expenses?dateFrom=2026-12-01&dateTo=2026-12-31')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Account' }), '2')

    expect(await screen.findByText('No expenses between 01/12/26 and 31/12/26.')).toBeInTheDocument()
    await vi.waitFor(() =>
      expect(reportRequests(requests).at(-1)?.url.searchParams.get('accountId')).toBe('2'),
    )
    expect(reportRequests(requests).at(-1)?.url.searchParams.get('dateFrom')).toBe('2026-12-01')
  })

  it('counts closed accounts only when asked, and offers them in the account filter then', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/reports/expenses?dateFrom=2026-12-01&dateTo=2026-12-31')

    const account = await screen.findByRole('combobox', { name: 'Account' })
    expect(within(account).queryByRole('option', { name: /Old card/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Include closed accounts' }))

    await vi.waitFor(() => expect(router.state.location.search).toContain('includeInactive=true'))
    await vi.waitFor(() =>
      expect(reportRequests(requests).at(-1)?.url.searchParams.get('includeInactive')).toBe('true'),
    )
    expect(await screen.findByText(/all accounts, closed ones included/)).toBeInTheDocument()
    expect(
      within(screen.getByRole('combobox', { name: 'Account' })).getByRole('option', {
        name: 'Old card (closed)',
      }),
    ).toBeInTheDocument()
  })

  it('hides the no category row when the backend leaves it out', async () => {
    mockBackend(() => testReport({ uncategorized: null }))

    await renderAt('/reports/expenses?accountId=2')

    await screen.findByRole('table', { name: 'Expenses by category' })
    expect(screen.queryByRole('link', { name: 'No category' })).not.toBeInTheDocument()
    expect(screen.getByText(/Amounts in CRC, Wallet only/)).toBeInTheDocument()
  })

  it('shows the error page for an account that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBackend(() =>
      jsonResponse(404, { status: 404, code: 'account.notFound', args: { id: 99 }, requestId: 'req-404' }),
    )

    await renderAt('/reports/expenses?accountId=99')

    expect(await screen.findByText(/This account does not exist/)).toBeInTheDocument()
  })
})
