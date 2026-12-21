import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import type { Account } from '../accounts/types.ts'
import { formatRate, todayIso } from '../money/format.ts'
import { routes } from '../routes.tsx'
import {
  baseCurrencySetting,
  currencies,
  emptyPage,
  jsonResponse,
  mockApiRequests,
  type ApiRequest,
} from '../test/api.ts'
import { logInAs } from '../test/auth.ts'

const [CRC, MXN, USD] = currencies

function account(id: number, name: string, currency: Account['currency']): Account {
  return { id, name, currency, accountType: 'BANK', bank: null, active: true, version: 0, balance: '0.00' }
}

const savings = account(1, 'Savings', CRC)
const visa = account(2, 'Visa', USD)
const wallet = account(3, 'Wallet', CRC)
const pesos = account(4, 'Pesos', MXN)

/** A fake backend: the base currency is CRC; `POST /transfers` answers what `create` gives. */
function mockBackend(create: (request: ApiRequest) => unknown = () => jsonResponse(201, {})) {
  return mockApiRequests((request) => {
    const { pathname } = request.url
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return []
    if (pathname.endsWith('/accounts')) {
      const content = [savings, visa, wallet, pesos]
      return { content, page: { size: 100, number: 0, totalElements: 4, totalPages: 1 } }
    }
    if (pathname.endsWith('/transfers') && request.method === 'POST') return create(request)
    if (pathname.endsWith('/transactions')) return emptyPage
    return {}
  })
}

/** Renders the app at `path`; `backTo` is the list the page was opened from (a link's state). */
async function renderAt(path: string, backTo?: string) {
  await logInAs()
  const [pathname, search] = path.split('?')
  const entry = { pathname, search: search ? `?${search}` : '', state: backTo ? { backTo } : null }
  const router = createMemoryRouter(routes, { initialEntries: [entry] })
  render(<RouterProvider router={router} />)
  return router
}

const posts = (requests: ApiRequest[]) => requests.filter((request) => request.method === 'POST')

async function chooseAccounts(user: ReturnType<typeof userEvent.setup>, from: string, to: string) {
  await user.selectOptions(await screen.findByRole('combobox', { name: 'From' }), from)
  await user.selectOptions(screen.getByRole('combobox', { name: 'To' }), to)
}

describe('new transfer page', () => {
  it('asks one amount for the same currency and sends it as both, with an idempotency key', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transfers/new')

    expect(screen.queryByRole('textbox', { name: /Amount/ })).not.toBeInTheDocument()
    await chooseAccounts(user, '1', '3')
    expect(screen.queryByRole('textbox', { name: /Amount received/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Cash withdrawal')
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '50000')
    await user.click(screen.getByRole('button', { name: 'Save transfer' }))

    expect(await screen.findByText('Transfer created.')).toBeInTheDocument()
    expect(router.state.location.pathname + router.state.location.search).toBe(
      '/transactions?transferCreated',
    )
    const [post] = posts(requests)
    expect(post.body).toEqual({
      fromAccountId: 1,
      toAccountId: 3,
      date: todayIso(),
      description: 'Cash withdrawal',
      fromAmount: '50000',
      toAmount: '50000',
      status: 'PENDING',
    })
    expect(post.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('asks the amount sent and received for different currencies', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/transfers/new?fromAccountId=1')

    expect(await screen.findByRole('combobox', { name: 'From' })).toHaveValue('1')
    await user.selectOptions(screen.getByRole('combobox', { name: 'To' }), '2')
    expect(screen.queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Card payment')
    await user.type(screen.getByRole('textbox', { name: 'Amount sent (CRC)' }), '163535.13')
    await user.type(screen.getByRole('textbox', { name: 'Amount received (USD)' }), '320.50')
    // Shown with thousands separators, sent without them.
    expect(screen.getByRole('textbox', { name: 'Amount sent (CRC)' })).toHaveValue('163,535.13')
    await user.click(screen.getByRole('button', { name: 'Save transfer' }))

    await vi.waitFor(() => expect(posts(requests)).toHaveLength(1))
    expect(posts(requests)[0].body).toMatchObject({ fromAmount: '163535.13', toAmount: '320.50' })
  })

  it('shows the exchange rate of the amounts while typing, both ways, and never sends it', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/transfers/new')

    // Neither account is in the base currency: still no rate to ask.
    await chooseAccounts(user, '2', '4')
    expect(screen.queryByRole('textbox', { name: /Exchange rate|Amount in/ })).not.toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'To pesos')
    await user.type(screen.getByRole('textbox', { name: 'Amount sent (USD)' }), '100')
    expect(screen.queryByText(/Exchange rate of these amounts/)).not.toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Amount received (MXN)' }), '1700')
    expect(
      screen.getByText(
        `Exchange rate of these amounts: 1 USD = ${formatRate('17.000000')} MXN (1 MXN = ${formatRate('0.058824')} USD).`,
      ),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save transfer' }))

    await vi.waitFor(() => expect(posts(requests)).toHaveLength(1))
    expect(posts(requests)[0].body).toEqual({
      fromAccountId: 2,
      toAccountId: 4,
      date: todayIso(),
      description: 'To pesos',
      fromAmount: '100',
      toAmount: '1700',
      status: 'PENDING',
    })
  })

  it('retries with the same idempotency key, and shows what the API refuses', async () => {
    let attempts = 0
    const requests = mockBackend(() =>
      attempts++ === 0
        ? jsonResponse(409, { status: 409, code: 'conflict.data', requestId: 'req-409' })
        : jsonResponse(422, { status: 422, code: 'transfer.rateOutOfRange', requestId: 'req-422' }),
    )
    const user = userEvent.setup()
    await renderAt('/transfers/new')

    await chooseAccounts(user, '1', '2')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Oops')
    await user.type(screen.getByRole('textbox', { name: 'Amount sent (CRC)' }), '10')
    await user.type(screen.getByRole('textbox', { name: 'Amount received (USD)' }), '9000')
    await user.click(screen.getByRole('button', { name: 'Save transfer' }))
    expect(await screen.findByText(/req-409/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save transfer' }))

    expect(await screen.findByText(/too far apart/)).toBeInTheDocument()
    const [first, retry] = posts(requests)
    expect(retry.headers.get('Idempotency-Key')).toBe(first.headers.get('Idempotency-Key'))
  })

  it('does not offer the account chosen on the other side', async () => {
    mockBackend()
    const user = userEvent.setup()
    await renderAt('/transfers/new?fromAccountId=1')

    const to = await screen.findByRole('combobox', { name: 'To' })
    expect(within(to).getByRole('option', { name: 'Savings (CRC)' })).toBeDisabled()
    await user.selectOptions(to, '3')
    const from = screen.getByRole('combobox', { name: 'From' })
    expect(within(from).getByRole('option', { name: 'Wallet (CRC)' })).toBeDisabled()
    expect(within(to).getByRole('option', { name: 'Savings (CRC)' })).toBeDisabled()
    await user.selectOptions(from, '2')
    expect(within(to).getByRole('option', { name: 'Savings (CRC)' })).toBeEnabled()
    expect(within(to).getByRole('option', { name: 'Visa (USD)' })).toBeDisabled()
  })

  it('starts the next new transfer on the last date saved', async () => {
    mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transfers/new?fromAccountId=1')

    const date = await screen.findByLabelText('Date')
    expect(date).toHaveValue(todayIso())
    await user.clear(date)
    await user.type(date, '2026-11-05')
    await user.selectOptions(screen.getByRole('combobox', { name: 'To' }), '3')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Cash')
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '10')
    await user.click(screen.getByRole('button', { name: 'Save transfer' }))
    expect(await screen.findByText('Transfer created.')).toBeInTheDocument()

    await router.navigate('/transfers/new')
    await vi.waitFor(() => expect(screen.getByLabelText('Date')).toHaveValue('2026-11-05'))
  })

  it('returns to the list it was opened from', async () => {
    mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transfers/new?fromAccountId=1', '/accounts/1/transactions?status=PENDING')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'To' }), '3')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Cash')
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '10')
    await user.click(screen.getByRole('button', { name: 'Save transfer' }))

    await vi.waitFor(() =>
      expect(router.state.location.pathname + router.state.location.search).toBe(
        '/accounts/1/transactions?status=PENDING&transferCreated',
      ),
    )
  })
})
