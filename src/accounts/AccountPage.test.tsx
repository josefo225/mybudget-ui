import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { formatAmount, formatDate, formatFlowAmount, todayIso } from '../money/format.ts'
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
import type { Transaction } from '../transactions/types.ts'
import type { Account } from './types.ts'

const [CRC, , USD] = currencies

function account(fields: Partial<Account> = {}): Account {
  return {
    id: 1,
    name: 'Savings',
    currency: CRC,
    accountType: 'BANK',
    bank: 'Bank A',
    active: true,
    version: 0,
    balance: '1250000.00',
    ...fields,
  }
}

const visa = account({
  name: 'Visa',
  currency: USD,
  accountType: 'CREDIT_CARD',
  bank: 'Bank B',
  balance: '-320.50',
})

function initialOf(owner: Account, fields: Partial<Transaction> = {}): Transaction {
  return {
    id: 11,
    date: '2026-12-01',
    account: { id: owner.id, name: owner.name, currency: owner.currency },
    description: 'Initial balance',
    type: 'INFLOW',
    amount: '500000.00',
    exchangeRate: '1.000000',
    baseAmount: '500000.00',
    category: null,
    status: 'INITIAL',
    bankDate: null,
    bankReference: null,
    bankDescription: null,
    transferTransactionId: null,
    version: 0,
    ...fields,
  }
}

type Change = (request: ApiRequest) => unknown

/**
 * A fake backend with one account that changes as the page saves it: `PUT`, `PATCH /active` and
 * `POST /transactions` succeed unless `change` answers something else (a Response) for them.
 */
function mockBackend(
  start: Account,
  { initial = null, change }: { initial?: Transaction | null; change?: Change } = {},
) {
  let current = start
  let initialBalance = initial
  return mockApiRequests((request) => {
    const { pathname } = request.url
    const answer = request.method === 'GET' ? undefined : change?.(request)
    if (answer instanceof Response) return answer
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/transactions') && request.method === 'POST') {
      initialBalance = initialOf(current, { ...(request.body as Partial<Transaction>) })
      return jsonResponse(201, initialBalance)
    }
    if (pathname.endsWith('/transactions')) {
      const content = initialBalance ? [initialBalance] : []
      return {
        content,
        page: { size: 1, number: 0, totalElements: content.length, totalPages: content.length },
      }
    }
    if (pathname.endsWith('/accounts/1/active')) {
      const { active } = request.body as { active: boolean }
      current = { ...current, active, version: current.version + 1 }
      return current
    }
    if (pathname.endsWith('/accounts/1')) {
      if (request.method === 'PUT') {
        const { name, accountType, bank } = request.body as Pick<Account, 'name' | 'accountType' | 'bank'>
        current = { ...current, name, accountType, bank: bank || null, version: current.version + 1 }
      }
      return current
    }
    return jsonResponse(404, { status: 404, code: 'account.notFound', args: { id: 9 }, requestId: 'req-404' })
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const conflict = (code: string) => jsonResponse(409, { status: 409, code, requestId: 'req-409' })
const sent = (requests: ApiRequest[], method: string) =>
  requests.filter((request) => request.method === method)

describe('account page', () => {
  it('shows the account details and its balance without planned transactions', async () => {
    const requests = mockBackend(visa)

    await renderAt('/accounts/1')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visa' })).toBeInTheDocument()
    const accountRequest = requests.find((request) => request.url.pathname.endsWith('/accounts/1'))
    expect(accountRequest?.url.searchParams.toString()).toBe('includeProjected=false')
    // Its initial balance: the list leaves initial balances out unless asked, with the account.
    const initialRequest = requests.find((request) => request.url.pathname.endsWith('/transactions'))
    expect(initialRequest?.url.searchParams.toString()).toBe(
      'accountId=1&status=INITIAL&includeInitial=true&size=1',
    )
    const details = screen.getAllByRole('definition')
    expect(details[0]).toHaveTextContent('Credit card')
    expect(details[1]).toHaveTextContent('Bank B')
    expect(details[2]).toHaveTextContent('(USD, $)')
    expect(details[3]).toHaveTextContent('Open')
    expect(
      within(details[4]).getByText(asShown(formatAmount('320.50', USD, { withCode: true }))),
    ).toBeInTheDocument()
    expect(within(details[4]).getByText('owed')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See its transactions' })).toHaveAttribute(
      'href',
      '/accounts/1/transactions',
    )
  })

  it('shows the error page for an account that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBackend(account())

    await renderAt('/accounts/9')

    expect(await screen.findByText('This account does not exist (id 9).')).toBeInTheDocument()
    expect(screen.getByText(/req-404/)).toBeInTheDocument()
  })

  it('saves the edited details with the loaded version, once something changed', async () => {
    const requests = mockBackend(account())
    const user = userEvent.setup()
    await renderAt('/accounts/1')

    const save = await screen.findByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()
    const name = screen.getByRole('textbox', { name: 'Name' })
    await user.clear(name)
    await user.type(name, 'Emergency fund')
    await user.clear(screen.getByRole('textbox', { name: 'Bank' }))
    expect(save).toBeEnabled()
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'Emergency fund' })).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toEqual({
      name: 'Emergency fund',
      accountType: 'BANK',
      bank: '',
      version: 0,
    })
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('says when the account was changed elsewhere', async () => {
    mockBackend(account(), { change: () => conflict('conflict.version') })
    const user = userEvent.setup()
    await renderAt('/accounts/1')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), ' 2')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText(/changed elsewhere/)).toBeInTheDocument()
    expect(screen.getByText(/req-409/)).toBeInTheDocument()
  })

  it('closes the account after confirming, then offers to reopen it', async () => {
    const requests = mockBackend(account())
    const user = userEvent.setup()
    await renderAt('/accounts/1')

    await user.click(await screen.findByRole('button', { name: 'Close the account' }))
    const dialog = screen.getByRole('dialog', { name: 'Close Savings?' })
    expect(dialog).toHaveTextContent(/read-only/)
    await user.click(within(dialog).getByRole('button', { name: 'Close the account' }))

    expect(await screen.findByText('Account closed.')).toBeInTheDocument()
    expect(sent(requests, 'PATCH')[0].body).toEqual({ active: false, version: 0 })
    expect(screen.getByRole('heading', { level: 1, name: 'Savings (closed)' })).toBeInTheDocument()
    expect(screen.getByText(/reopen it to set its initial balance/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reopen the account' }))

    expect(await screen.findByText('Account reopened.')).toBeInTheDocument()
    expect(sent(requests, 'PATCH')[1].body).toEqual({ active: true, version: 1 })
  })

  it('sets the initial balance in the base currency, without an exchange rate', async () => {
    const requests = mockBackend(account())
    const user = userEvent.setup()
    await renderAt('/accounts/1')

    const amount = await screen.findByRole('textbox', { name: 'Amount (CRC)' })
    expect(screen.getByLabelText('Date')).toHaveValue(todayIso())
    expect(screen.getByRole('combobox', { name: 'Kind' })).toHaveValue('INFLOW')
    expect(screen.queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    await user.type(amount, '500000.50')
    await user.click(screen.getByRole('button', { name: 'Set initial balance' }))

    expect(await screen.findByText('Initial balance saved.')).toBeInTheDocument()
    const [post] = sent(requests, 'POST')
    expect(post.body).toEqual({
      accountId: 1,
      date: todayIso(),
      description: 'Initial balance',
      type: 'INFLOW',
      amount: '500000.50',
      status: 'INITIAL',
    })
    expect(post.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
    expect(screen.getByText(asShown(formatFlowAmount('500000.50', 'INFLOW', CRC)))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Set initial balance' })).not.toBeInTheDocument()
  })

  it("asks a card's debt with the exchange rate, and retries with the same idempotency key", async () => {
    let attempts = 0
    const requests = mockBackend(visa, {
      change: (request) => {
        if (request.method === 'POST' && attempts++ === 0) return conflict('conflict.data')
        return undefined
      },
    })
    const user = userEvent.setup()
    await renderAt('/accounts/1')

    expect(await screen.findByRole('combobox', { name: 'Kind' })).toHaveValue('OUTFLOW')
    await user.type(screen.getByRole('textbox', { name: 'Amount (USD)' }), '320.50')
    await user.type(screen.getByRole('textbox', { name: 'Exchange rate (USD to CRC)' }), '510.25')
    // The help next to the rate: the amount in the base currency, never sent.
    expect(screen.getByRole('textbox', { name: 'Amount in CRC' })).toHaveValue('163,535.1250')
    await user.click(screen.getByRole('button', { name: 'Set initial balance' }))
    expect(await screen.findByText(/req-409/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Set initial balance' }))

    expect(await screen.findByText('Initial balance saved.')).toBeInTheDocument()
    const [first, retry] = sent(requests, 'POST')
    expect(first.body).toMatchObject({ type: 'OUTFLOW', amount: '320.50', exchangeRate: '510.25' })
    expect(retry.headers.get('Idempotency-Key')).toBe(first.headers.get('Idempotency-Key'))
  })

  it('shows the initial balance the account already has, with no form', async () => {
    const savings = account()
    mockBackend(savings, { initial: initialOf(savings) })

    await renderAt('/accounts/1')

    const section = await screen.findByRole('region', { name: 'Initial balance' })
    expect(within(section).getByText(asShown(formatDate('2026-12-01')))).toBeInTheDocument()
    expect(
      within(section).getByText(asShown(formatFlowAmount('500000.00', 'INFLOW', CRC))),
    ).toBeInTheDocument()
    expect(within(section).queryByRole('button')).not.toBeInTheDocument()
    expect(within(section).getByRole('link', { name: 'Edit initial balance' })).toHaveAttribute(
      'href',
      '/transactions/11',
    )
  })

  it('shows the field errors of the initial balance', async () => {
    mockBackend(account(), {
      change: () =>
        jsonResponse(400, {
          status: 400,
          code: 'request.validation',
          requestId: 'req-400',
          errors: {
            amount: {
              code: 'Digits',
              args: { integer: 15, fraction: 4 },
              message: 'numeric value out of bounds',
            },
          },
        }),
    })
    const user = userEvent.setup()
    await renderAt('/accounts/1')

    const amount = await screen.findByRole('textbox', { name: 'Amount (CRC)' })
    await user.type(amount, '1.12345')
    await user.click(screen.getByRole('button', { name: 'Set initial balance' }))

    await vi.waitFor(() => expect(amount).toHaveAccessibleDescription(/At most 15 digits/))
    expect(amount).toBeInvalid()
  })
})
