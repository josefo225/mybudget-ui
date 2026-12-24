import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { formatFlowAmount, formatRate } from '../money/format.ts'
import { routes } from '../routes.tsx'
import {
  asShown,
  baseCurrencySetting,
  currencies,
  emptyPage,
  jsonResponse,
  mockApiRequests,
  type ApiRequest,
} from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { testTree } from '../test/categories.ts'
import type { Transaction } from './types.ts'

const [CRC, , USD] = currencies

function transaction(fields: Partial<Transaction> = {}): Transaction {
  return {
    id: 7,
    date: '2026-12-20',
    account: { id: 1, name: 'Savings', currency: CRC },
    description: 'Lunch',
    type: 'OUTFLOW',
    amount: '2500.5000',
    exchangeRate: '1.000000',
    baseAmount: '2500.50',
    category: { id: 2, name: 'Groceries' },
    status: 'PENDING',
    bankDate: null,
    bankReference: null,
    bankDescription: null,
    transferTransactionId: null,
    version: 0,
    ...fields,
  }
}

type Change = (request: ApiRequest) => Response | undefined

/**
 * A fake backend with one transaction that changes as the page saves it (version + 1), unless
 * `change` answers something else (a Response) for a change.
 */
function mockBackend(start: Transaction, change?: Change) {
  let current = start
  return mockApiRequests((request) => {
    const { pathname } = request.url
    const answer = request.method === 'GET' ? undefined : change?.(request)
    if (answer) return answer
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return testTree().filter(({ active }) => active)
    if (pathname.endsWith('/accounts')) return emptyPage
    if (pathname.endsWith('/accounts/1')) {
      return {
        id: 1,
        name: 'Savings',
        currency: CRC,
        accountType: 'BANK',
        bank: null,
        active: true,
        version: 0,
        balance: '0.00',
      }
    }
    if (pathname.endsWith('/transactions')) return emptyPage
    if (pathname.endsWith('/transactions/7/status')) {
      const { status } = request.body as Pick<Transaction, 'status'>
      current = { ...current, status, version: current.version + 1 }
      return current
    }
    if (pathname.endsWith('/transactions/7')) {
      if (request.method === 'DELETE') return new Response(null, { status: 204 })
      if (request.method === 'PUT') {
        const { description, amount } = request.body as Pick<Transaction, 'description' | 'amount'>
        current = { ...current, description, amount, version: current.version + 1 }
      }
      return current
    }
    return jsonResponse(404, {
      status: 404,
      code: 'transaction.notFound',
      args: { id: 9 },
      requestId: 'req-404',
    })
  })
}

/** Renders the app at `path`; `backTo` is the list the page was opened from (a link's state). */
async function renderAt(path: string, backTo?: string) {
  await logInAs()
  const entry = { pathname: path, state: backTo ? { backTo } : null }
  const router = createMemoryRouter(routes, { initialEntries: [entry] })
  render(<RouterProvider router={router} />)
  return router
}

/** The suggestions of a searchable field (its datalist: not in the accessibility tree). */
function suggestions(input: HTMLElement): string[] {
  const list = document.getElementById(input.getAttribute('list') ?? '')
  return Array.from(list?.querySelectorAll('option') ?? [], (option) => option.value)
}

const sent = (requests: ApiRequest[], method: string) =>
  requests.filter((request) => request.method === method)

describe('transaction page', () => {
  it('shows the transaction with its exact amount, and the rate and base amount in another currency', async () => {
    mockBackend(
      transaction({
        account: { id: 2, name: 'Visa', currency: USD },
        amount: '120.0000',
        exchangeRate: '510.250000',
        baseAmount: '61230.00',
        bankReference: 'REF-9',
      }),
    )

    await renderAt('/transactions/7')

    expect(await screen.findByRole('heading', { level: 1, name: 'Lunch' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Visa' })).toHaveAttribute('href', '/accounts/2')
    expect(
      screen.getByText(asShown(formatFlowAmount('120.0000', 'OUTFLOW', USD, { withCode: true }))),
    ).toBeInTheDocument()
    expect(screen.getByText(formatRate('510.250000'))).toBeInTheDocument()
    expect(screen.getByText(asShown(formatFlowAmount('61230.00', 'OUTFLOW', CRC)))).toBeInTheDocument()
    expect(screen.getByText('REF-9')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount (USD)' })).toHaveValue('120.0000')
    expect(screen.getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })).toHaveValue('510.250000')
  })

  it('shows the error page for a transaction that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBackend(transaction())

    await renderAt('/transactions/9')

    expect(await screen.findByText(/req-404/)).toBeInTheDocument()
  })

  it('saves every field with the loaded version, once something changed, without a rate in the base currency', async () => {
    const requests = mockBackend(transaction())
    const user = userEvent.setup()
    await renderAt('/transactions/7')

    const save = await screen.findByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()
    expect(screen.queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    const description = screen.getByRole('textbox', { name: 'Description' })
    await user.clear(description)
    await user.type(description, 'Team lunch')
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toEqual({
      date: '2026-12-20',
      description: 'Team lunch',
      type: 'OUTFLOW',
      amount: '2500.5000',
      categoryId: 2,
      bankDate: null,
      bankReference: '',
      bankDescription: '',
      version: 0,
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Team lunch' })).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())
  })

  it('saves another category picked in one step, as picking a suggestion does', async () => {
    const requests = mockBackend(transaction())
    const user = userEvent.setup()
    await renderAt('/transactions/7')

    const category = await screen.findByRole('combobox', { name: 'Category' })
    // Picking a suggestion replaces the whole text at once (one change, which turns Save on).
    await user.tripleClick(category)
    await user.paste('Home › Furniture')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toMatchObject({ categoryId: 4 })
  })

  it('keeps a category closed after it was chosen', async () => {
    mockBackend(transaction({ category: { id: 7, name: 'Old' } }))

    await renderAt('/transactions/7')

    const category = await screen.findByRole('combobox', { name: 'Category' })
    expect(category).toHaveValue('Old (closed)')
    expect(suggestions(category)).toContain('Old (closed)')
  })

  it('says when the transaction was changed elsewhere', async () => {
    mockBackend(transaction(), () =>
      jsonResponse(409, { status: 409, code: 'conflict.version', requestId: 'req-409' }),
    )
    const user = userEvent.setup()
    await renderAt('/transactions/7')

    await user.type(await screen.findByRole('textbox', { name: 'Description' }), '!')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText(/changed elsewhere/)).toBeInTheDocument()
  })

  it('marks a pending transaction as reconciled, with the loaded version', async () => {
    const requests = mockBackend(transaction())
    const user = userEvent.setup()
    await renderAt('/transactions/7')

    await user.click(await screen.findByRole('button', { name: 'Mark as reconciled' }))

    expect(await screen.findByText('Status changed.')).toBeInTheDocument()
    expect(sent(requests, 'PATCH')[0].body).toEqual({ status: 'RECONCILED', version: 0 })
    // Reconciled: no more edit or delete, and the way back to pending.
    expect(await screen.findByText(/change the status back to Pending first/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete the transaction' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change back to pending' })).toBeInTheDocument()
  })

  it('marks a planned transaction as pending, and offers no other change', async () => {
    const requests = mockBackend(transaction({ status: 'PROJECTED' }))
    const user = userEvent.setup()
    await renderAt('/transactions/7')

    const status = await screen.findByRole('region', { name: 'Status' })
    expect(
      within(status)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Mark as pending'])
    await user.click(within(status).getByRole('button', { name: 'Mark as pending' }))

    await vi.waitFor(() =>
      expect(sent(requests, 'PATCH')[0]?.body).toEqual({ status: 'PENDING', version: 0 }),
    )
    expect(await screen.findByRole('button', { name: 'Mark as reconciled' })).toBeInTheDocument()
  })

  it('changes a reconciled transaction back to pending', async () => {
    const requests = mockBackend(transaction({ status: 'RECONCILED' }))
    const user = userEvent.setup()
    await renderAt('/transactions/7')

    await user.click(await screen.findByRole('button', { name: 'Change back to pending' }))

    expect(await screen.findByRole('button', { name: 'Save changes' })).toBeInTheDocument()
    expect(sent(requests, 'PATCH')[0].body).toEqual({ status: 'PENDING', version: 0 })
  })

  it('fills in the rate from the amount in the base currency, and sends only the rate', async () => {
    const requests = mockBackend(
      transaction({
        account: { id: 2, name: 'Visa', currency: USD },
        amount: '120.0000',
        exchangeRate: '500.000000',
        baseAmount: '60000.0000',
      }),
    )
    const user = userEvent.setup()
    await renderAt('/transactions/7')

    const base = await screen.findByRole('textbox', { name: 'Amount in CRC' })
    const rate = screen.getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })
    expect(base).toHaveValue('60,000.0000')
    await user.clear(base)
    await user.type(base, '61230')
    expect(rate).toHaveValue('510.250000')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await vi.waitFor(() => expect(sent(requests, 'PUT')).toHaveLength(1))
    const body = sent(requests, 'PUT')[0].body
    expect(body).toMatchObject({ amount: '120.0000', exchangeRate: '510.250000' })
    expect(body).not.toHaveProperty('baseAmount')
  })

  it("returns after deleting to the list it was opened from, like an account's transactions", async () => {
    mockBackend(transaction())
    const user = userEvent.setup()
    const router = await renderAt('/transactions/7', '/accounts/1/transactions?status=PENDING')

    await user.click(await screen.findByRole('button', { name: 'Delete the transaction' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete the transaction' }),
    )

    expect(await screen.findByText('Transaction deleted.')).toBeInTheDocument()
    expect(router.state.location.pathname + router.state.location.search).toBe(
      '/accounts/1/transactions?status=PENDING&deleted',
    )
  })

  it('shows no rate or base amount for a transfer side that has none', async () => {
    mockBackend(
      transaction({
        account: { id: 2, name: 'Visa', currency: USD },
        amount: '100.0000',
        exchangeRate: '0.000000',
        baseAmount: '0.00',
        transferTransactionId: 8,
        category: null,
      }),
    )

    await renderAt('/transactions/7')

    expect(await screen.findByText(/one side of a transfer/)).toBeInTheDocument()
    expect(screen.queryByText('Exchange rate')).not.toBeInTheDocument()
    expect(screen.queryByText('In your base currency')).not.toBeInTheDocument()
  })

  it('offers only the status for one side of a transfer', async () => {
    mockBackend(transaction({ transferTransactionId: 8, category: null }))

    await renderAt('/transactions/7')

    expect(await screen.findByText(/one side of a transfer/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open the transfer' })).toHaveAttribute('href', '/transfers/7')
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete the transaction' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mark as reconciled' })).toBeInTheDocument()
  })

  it('deletes the transaction after confirming, then the list says so', async () => {
    const requests = mockBackend(transaction())
    const user = userEvent.setup()
    const router = await renderAt('/transactions/7')

    await user.click(await screen.findByRole('button', { name: 'Delete the transaction' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete Lunch?' })
    expect(dialog).toHaveTextContent(/cannot be undone/)
    await user.click(within(dialog).getByRole('button', { name: 'Delete the transaction' }))

    expect(await screen.findByText('Transaction deleted.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/transactions')
    expect(sent(requests, 'DELETE')).toHaveLength(1)
  })

  it('edits an initial balance without category or status change', async () => {
    mockBackend(transaction({ status: 'INITIAL', category: null, type: 'INFLOW' }))

    await renderAt('/transactions/7')

    expect(await screen.findByRole('button', { name: 'Save changes' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Category' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Status' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete the transaction' })).toBeInTheDocument()
  })
})
