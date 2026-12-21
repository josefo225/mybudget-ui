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
import type { Transaction } from '../transactions/types.ts'
import type { Transfer } from './types.ts'

const [CRC, MXN, USD] = currencies

function side(fields: Partial<Transaction>): Transaction {
  return {
    id: 11,
    date: '2026-12-20',
    account: { id: 1, name: 'Savings', currency: CRC },
    description: 'Card payment',
    type: 'OUTFLOW',
    amount: '163535.1300',
    exchangeRate: '1.000000',
    baseAmount: '163535.13',
    category: null,
    status: 'PENDING',
    bankDate: null,
    bankReference: null,
    bankDescription: null,
    transferTransactionId: 12,
    version: 0,
    ...fields,
  }
}

/** Savings (CRC) → Visa (USD). */
const toVisa: Transfer = {
  from: side({}),
  to: side({
    id: 12,
    account: { id: 2, name: 'Visa', currency: USD },
    type: 'INFLOW',
    amount: '320.5000',
    exchangeRate: '510.250000',
    transferTransactionId: 11,
  }),
  rate: '0.001960',
}

/** Visa (USD) → Pesos (MXN): neither is in CRC, so both sides have no rate ("0"). */
const toPesos: Transfer = {
  from: side({
    account: { id: 2, name: 'Visa', currency: USD },
    amount: '100.0000',
    exchangeRate: '0.000000',
    baseAmount: '0.00',
  }),
  to: side({
    id: 12,
    account: { id: 4, name: 'Pesos', currency: MXN },
    type: 'INFLOW',
    amount: '1700.0000',
    exchangeRate: '0.000000',
    baseAmount: '0.00',
    transferTransactionId: 11,
  }),
  rate: '17.000000',
}

/** Savings (CRC) → Wallet (CRC): one amount. */
const toWallet: Transfer = {
  from: side({ amount: '50000.0000', baseAmount: '50000.00' }),
  to: side({
    id: 12,
    account: { id: 3, name: 'Wallet', currency: CRC },
    type: 'INFLOW',
    amount: '50000.0000',
    baseAmount: '50000.00',
    transferTransactionId: 11,
  }),
  rate: '1.000000',
}

type Change = (request: ApiRequest) => Response | undefined

/**
 * A fake backend with one transfer (ids 11 and 12) that changes as the page saves it (versions
 * + 1), unless `change` answers something else (a Response) for a change.
 */
function mockBackend(start: Transfer, change?: Change) {
  let current = start
  return mockApiRequests((request) => {
    const { pathname } = request.url
    const answer = request.method === 'GET' ? undefined : change?.(request)
    if (answer) return answer
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return []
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
    const status = /\/transactions\/(\d+)\/status$/.exec(pathname)
    if (status) {
      const id = Number(status[1])
      const body = request.body as Pick<Transaction, 'status'>
      const renew = (transaction: Transaction) =>
        transaction.id === id
          ? { ...transaction, status: body.status, version: transaction.version + 1 }
          : transaction
      current = { ...current, from: renew(current.from), to: renew(current.to) }
      return current.from.id === id ? current.from : current.to
    }
    if (/\/transfers\/(11|12)$/.test(pathname)) {
      if (request.method === 'DELETE') return new Response(null, { status: 204 })
      if (request.method === 'PUT') {
        const { date, description, fromAmount, toAmount } = request.body as Record<string, string>
        const renew = (transaction: Transaction, amount: string) => ({
          ...transaction,
          date,
          description,
          amount,
          version: transaction.version + 1,
        })
        current = { ...current, from: renew(current.from, fromAmount), to: renew(current.to, toAmount) }
      }
      return current
    }
    return jsonResponse(404, {
      status: 404,
      code: 'transfer.notFound',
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

const sent = (requests: ApiRequest[], method: string) =>
  requests.filter((request) => request.method === method)

/** The status row of one side ("From Savings", "To Visa"). */
function sideRow(label: string): HTMLElement {
  const row = screen.getByText(label).closest('form')
  if (!row) throw new Error(`No status row for ${label}`)
  return row
}

describe('transfer page', () => {
  it('shows both sides with their exact amounts and the rate between them', async () => {
    mockBackend(toVisa)

    await renderAt('/transfers/11')

    expect(await screen.findByRole('heading', { level: 1, name: 'Card payment' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Savings' })).toHaveAttribute('href', '/accounts/1')
    expect(screen.getByRole('link', { name: 'Visa' })).toHaveAttribute('href', '/accounts/2')
    expect(screen.getByText(asShown(formatFlowAmount('163535.1300', 'OUTFLOW', CRC)))).toBeInTheDocument()
    expect(
      screen.getByText(asShown(formatFlowAmount('320.5000', 'INFLOW', USD, { withCode: true }))),
    ).toBeInTheDocument()
    expect(screen.getByText(`1 CRC = ${formatRate('0.001960')} USD`)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount sent (CRC)' })).toHaveValue('163,535.1300')
    expect(screen.getByRole('textbox', { name: 'Amount received (USD)' })).toHaveValue('320.5000')
  })

  it('shows the error page for a transfer that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBackend(toVisa)

    await renderAt('/transfers/9')

    expect(await screen.findByText(/req-404/)).toBeInTheDocument()
  })

  it('saves the amounts with both versions, once one changed', async () => {
    const requests = mockBackend(toVisa)
    const user = userEvent.setup()
    await renderAt('/transfers/11')

    const save = await screen.findByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()
    const received = screen.getByRole('textbox', { name: 'Amount received (USD)' })
    await user.clear(received)
    await user.type(received, '321')
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toEqual({
      date: '2026-12-20',
      description: 'Card payment',
      fromAmount: '163535.1300',
      toAmount: '321',
      fromVersion: 0,
      toVersion: 0,
    })
    // The form starts again from the saved amounts, with nothing to save.
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())
    expect(screen.getByRole('textbox', { name: 'Amount received (USD)' })).toHaveValue('321')
  })

  it('sends one amount as both for the same currency', async () => {
    const requests = mockBackend(toWallet)
    const user = userEvent.setup()
    await renderAt('/transfers/11')

    const amount = await screen.findByRole('textbox', { name: 'Amount (CRC)' })
    expect(screen.queryByText(/1 CRC =/)).not.toBeInTheDocument()
    await user.clear(amount)
    await user.type(amount, '60000')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await vi.waitFor(() => expect(sent(requests, 'PUT')).toHaveLength(1))
    expect(sent(requests, 'PUT')[0].body).toEqual({
      date: '2026-12-20',
      description: 'Card payment',
      fromAmount: '60000',
      toAmount: '60000',
      fromVersion: 0,
      toVersion: 0,
    })
  })

  it('shows the exchange rate of the amounts while editing, without asking a base rate', async () => {
    const requests = mockBackend(toPesos)
    const user = userEvent.setup()
    await renderAt('/transfers/11')

    expect(
      await screen.findByText(
        `Exchange rate of these amounts: 1 USD = ${formatRate('17.000000')} MXN (1 MXN = ${formatRate('0.058824')} USD).`,
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Exchange rate|Amount in/ })).not.toBeInTheDocument()
    const received = screen.getByRole('textbox', { name: 'Amount received (MXN)' })
    await user.clear(received)
    await user.type(received, '1800')
    expect(
      screen.getByText(
        `Exchange rate of these amounts: 1 USD = ${formatRate('18.000000')} MXN (1 MXN = ${formatRate('0.055556')} USD).`,
      ),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await vi.waitFor(() => expect(sent(requests, 'PUT')).toHaveLength(1))
    expect(sent(requests, 'PUT')[0].body).toEqual({
      date: '2026-12-20',
      description: 'Card payment',
      fromAmount: '100.0000',
      toAmount: '1800',
      fromVersion: 0,
      toVersion: 0,
    })
  })

  it('changes the date and description of both sides', async () => {
    const requests = mockBackend(toVisa)
    const user = userEvent.setup()
    await renderAt('/transfers/11')

    const date = await screen.findByLabelText('Date')
    expect(date).toHaveValue('2026-12-20')
    const description = screen.getByRole('textbox', { name: 'Description' })
    expect(description).toHaveValue('Card payment')
    await user.clear(date)
    await user.type(date, '2026-12-18')
    await user.clear(description)
    await user.type(description, 'Visa payment')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toEqual({
      date: '2026-12-18',
      description: 'Visa payment',
      fromAmount: '163535.1300',
      toAmount: '320.5000',
      fromVersion: 0,
      toVersion: 0,
    })
    // The page shows the transfer as saved: the new name and date, nothing more to save.
    expect(await screen.findByRole('heading', { level: 1, name: 'Visa payment' })).toBeInTheDocument()
    expect(screen.getByText('18/12/26')).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())
  })

  it('says when the transfer was changed elsewhere', async () => {
    mockBackend(toVisa, (request) =>
      request.method === 'PUT'
        ? jsonResponse(409, { status: 409, code: 'conflict.version', requestId: 'req-409' })
        : undefined,
    )
    const user = userEvent.setup()
    await renderAt('/transfers/11')

    const received = await screen.findByRole('textbox', { name: 'Amount received (USD)' })
    await user.clear(received)
    await user.type(received, '321')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText(/changed elsewhere/)).toBeInTheDocument()
    expect(screen.getByText(/req-409/)).toBeInTheDocument()
  })

  it('changes each side’s status on its own; a reconciled side stops the edit and delete', async () => {
    const requests = mockBackend(toVisa)
    const user = userEvent.setup()
    await renderAt('/transfers/11')

    await screen.findByText('From Savings')
    await user.click(within(sideRow('To Visa')).getByRole('button', { name: 'Mark as reconciled' }))

    await vi.waitFor(() =>
      expect(
        within(sideRow('To Visa')).getByRole('button', { name: 'Change back to pending' }),
      ).toBeVisible(),
    )
    expect(sent(requests, 'PATCH')[0].url.pathname).toMatch(/\/transactions\/12\/status$/)
    expect(sent(requests, 'PATCH')[0].body).toEqual({ status: 'RECONCILED', version: 0 })
    expect(within(sideRow('From Savings')).getByRole('button', { name: 'Mark as reconciled' })).toBeVisible()
    expect(screen.getByText(/A side of this transfer is reconciled/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete the transfer' })).not.toBeInTheDocument()
  })

  it('deletes both sides after confirming, then the list it came from says so', async () => {
    const requests = mockBackend(toVisa)
    const user = userEvent.setup()
    const router = await renderAt('/transfers/11', '/accounts/1/transactions?status=PENDING')

    await user.click(await screen.findByRole('button', { name: 'Delete the transfer' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete Card payment?' })
    expect(dialog).toHaveTextContent(/in Savings and in Visa/)
    await user.click(within(dialog).getByRole('button', { name: 'Delete the transfer' }))

    expect(await screen.findByText('Transfer deleted.')).toBeInTheDocument()
    expect(router.state.location.pathname + router.state.location.search).toBe(
      '/accounts/1/transactions?status=PENDING&transferDeleted',
    )
    expect(sent(requests, 'DELETE')[0].url.pathname).toMatch(/\/transfers\/11$/)
  })
})
