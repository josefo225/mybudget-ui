import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import type { Account } from '../accounts/types.ts'
import { routes } from '../routes.tsx'
import { baseCurrencySetting, currencies, jsonResponse, mockApiRequests } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { testTree } from '../test/categories.ts'
import type { Transaction } from './types.ts'

const [, , USD] = currencies

const visa: Account = {
  id: 2,
  name: 'Visa',
  currency: USD,
  accountType: 'CREDIT_CARD',
  bank: 'Bank B',
  active: true,
  version: 0,
  balance: '-320.50',
}

const lunch: Transaction = {
  id: 1,
  date: '2026-12-20',
  account: { id: 2, name: 'Visa', currency: USD },
  description: 'Lunch',
  type: 'OUTFLOW',
  amount: '25.50',
  exchangeRate: '510.250000',
  baseAmount: '13011.38',
  category: null,
  status: 'PENDING',
  bankDate: null,
  bankReference: null,
  bankDescription: null,
  transferTransactionId: null,
  version: 0,
}

function pageOf(content: Transaction[]) {
  return { content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } }
}

/** A fake backend with the Visa account; `/transactions` answers what `list` gives. */
function mockBackend(account: Account = visa, list: () => unknown = () => pageOf([lunch])) {
  return mockApiRequests(({ url, method }) => {
    const { pathname } = url
    if (pathname.endsWith('/transactions/status') && method === 'PATCH')
      return [{ ...lunch, status: 'RECONCILED', version: lunch.version + 1 }]
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return testTree()
    if (pathname.endsWith('/accounts/2')) return account
    if (pathname.endsWith('/transactions')) return list()
    return jsonResponse(404, { status: 404, code: 'account.notFound', args: { id: 9 }, requestId: 'req-404' })
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const lastQuery = (requests: ReturnType<typeof mockBackend>) =>
  requests
    .filter(({ url }) => url.pathname.endsWith('/transactions'))
    .at(-1)
    ?.url.searchParams.toString()

describe('transactions of one account', () => {
  it('shows the account as a label, fixed: no account filter or column', async () => {
    const requests = mockBackend()

    await renderAt('/accounts/2/transactions')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Transactions Visa · USD' }),
    ).toBeInTheDocument()
    expect(lastQuery(requests)).toBe('accountId=2')
    expect(screen.queryByRole('combobox', { name: 'Account' })).not.toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Transactions' })
    expect(within(table).queryByRole('columnheader', { name: 'Account' })).not.toBeInTheDocument()
    expect(within(table).getByRole('link', { name: 'Lunch' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Visa' })).toHaveAttribute('href', '/accounts/2')
    expect(screen.getByRole('link', { name: 'New transaction' })).toHaveAttribute(
      'href',
      '/accounts/2/transactions/new',
    )
    expect(screen.getByRole('link', { name: 'New transfer' })).toHaveAttribute(
      'href',
      '/transfers/new?fromAccountId=2',
    )
  })

  it('keeps the account in every search, and adds the initial balance only when asked', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/accounts/2/transactions?accountId=1')

    const initial = await screen.findByRole('checkbox', { name: 'Initial balance' })
    expect(initial).not.toBeChecked()
    expect(lastQuery(requests)).toBe('accountId=2')
    await user.click(initial)

    await vi.waitFor(() => expect(router.state.location.search).toBe('?includeInitial=true'))
    await vi.waitFor(() => expect(lastQuery(requests)).toBe('accountId=2&includeInitial=true'))
    expect(router.state.location.pathname).toBe('/accounts/2/transactions')
  })

  it('clears its filters back to the same account', async () => {
    mockBackend()

    await renderAt('/accounts/2/transactions?status=PENDING')

    expect(await screen.findByRole('link', { name: 'Clear filters' })).toHaveAttribute(
      'href',
      '/accounts/2/transactions',
    )
  })

  it('says when the account has no transactions, and offers no new one in a closed account', async () => {
    mockBackend({ ...visa, active: false }, () => pageOf([]))

    await renderAt('/accounts/2/transactions')

    expect(await screen.findByText('This account has no transactions yet.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('(closed)')
    expect(screen.queryByRole('link', { name: 'New transaction' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'New transfer' })).not.toBeInTheDocument()
  })

  it('changes the status of the selected transactions, staying on the account', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/accounts/2/transactions')

    await user.click(await screen.findByRole('checkbox', { name: 'Select all on this page' }))
    await user.click(screen.getByRole('button', { name: 'Mark 1 as reconciled' }))

    expect(await screen.findByText('Changed to Reconciled: 1 transaction(s).')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/accounts/2/transactions')
    const sent = requests.find(({ method }) => method === 'PATCH')
    expect(sent?.body).toEqual({
      status: 'RECONCILED',
      transactions: [{ id: lunch.id, version: lunch.version }],
    })
  })

  it('shows the error page for an account that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBackend()

    await renderAt('/accounts/9/transactions')

    expect(await screen.findByText('This account does not exist (id 9).')).toBeInTheDocument()
  })
})
