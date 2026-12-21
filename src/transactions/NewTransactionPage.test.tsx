import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import type { Account } from '../accounts/types.ts'
import { todayIso } from '../money/format.ts'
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
import { testTree } from '../test/categories.ts'
import type { Transaction } from './types.ts'

const [CRC, , USD] = currencies

const savings: Account = {
  id: 1,
  name: 'Savings',
  currency: CRC,
  accountType: 'BANK',
  bank: 'Bank A',
  active: true,
  version: 0,
  balance: '0.00',
}
const visa: Account = { ...savings, id: 2, name: 'Visa', currency: USD, accountType: 'CREDIT_CARD' }

const created: Transaction = {
  id: 7,
  date: '2026-12-20',
  account: { id: 1, name: 'Savings', currency: CRC },
  description: 'Lunch',
  type: 'OUTFLOW',
  amount: '2500.5000',
  exchangeRate: '1.000000',
  baseAmount: '2500.50',
  category: null,
  status: 'PENDING',
  bankDate: null,
  bankReference: null,
  bankDescription: null,
  transferTransactionId: null,
  version: 0,
}

/** A fake backend: the base currency is set; `POST /transactions` answers what `create` gives. */
function mockBackend(create: (request: ApiRequest) => unknown = () => jsonResponse(201, created)) {
  return mockApiRequests((request) => {
    const { pathname } = request.url
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/accounts')) {
      return { content: [savings, visa], page: { size: 100, number: 0, totalElements: 2, totalPages: 1 } }
    }
    if (pathname.endsWith('/categories')) return testTree().filter(({ active }) => active)
    if (pathname.endsWith('/transactions') && request.method === 'POST') return create(request)
    if (pathname.endsWith('/transactions')) return emptyPage
    if (pathname.endsWith('/accounts/2')) return visa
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

/** The suggestions of a searchable field (its datalist: not in the accessibility tree). */
function suggestions(input: HTMLElement): string[] {
  const list = document.getElementById(input.getAttribute('list') ?? '')
  return Array.from(list?.querySelectorAll('option') ?? [], (option) => option.value)
}

const posts = (requests: ApiRequest[]) => requests.filter((request) => request.method === 'POST')

describe('new transaction page', () => {
  it('records a transaction with an idempotency key, then returns to the list, which says so', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transactions/new')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Account' }), '1')
    const accountsRequest = requests.find(({ url }) => url.pathname.endsWith('/accounts'))
    expect(accountsRequest?.url.searchParams.toString()).toBe('active=true&size=100')
    expect(screen.getByLabelText('Date')).toHaveValue(todayIso())
    expect(screen.queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Lunch')
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '2500.50')
    await user.type(screen.getByRole('combobox', { name: 'Category' }), 'Food › Groceries')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))

    expect(await screen.findByText('Transaction created.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/transactions')
    expect(router.state.location.search).toBe('?created')
    const [post] = posts(requests)
    expect(post.body).toEqual({
      accountId: 1,
      status: 'PENDING',
      date: todayIso(),
      description: 'Lunch',
      type: 'OUTFLOW',
      amount: '2500.50',
      categoryId: 2,
      bankDate: null,
      bankReference: '',
      bankDescription: '',
    })
    expect(post.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('searches the category above the description, and sends its name for a blank description', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/transactions/new?accountId=1')

    const category = await screen.findByRole('combobox', { name: 'Category' })
    const description = screen.getByRole('textbox', { name: 'Description' })
    // The category comes first in the form.
    expect(category.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(description).not.toBeRequired()
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '2500')

    // Text that is no category is refused before sending.
    await user.type(category, 'groc')
    expect(category).toBeInvalid()
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))
    expect(posts(requests)).toHaveLength(0)

    await user.clear(category)
    await user.type(category, 'Food › Groceries')
    expect(category).toBeValid()
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))

    expect(await screen.findByText('Transaction created.')).toBeInTheDocument()
    expect(posts(requests)[0].body).toMatchObject({ categoryId: 2, description: 'Groceries' })
  })

  it('sends no category when the field is left empty', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/transactions/new?accountId=1')

    await user.type(await screen.findByRole('textbox', { name: 'Description' }), 'Lunch')
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '2500')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))

    await vi.waitFor(() => expect(posts(requests)).toHaveLength(1))
    expect(posts(requests)[0].body).toMatchObject({ categoryId: null, description: 'Lunch' })
  })

  it('starts the next new transaction on the last date saved', async () => {
    mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transactions/new?accountId=1')

    const date = await screen.findByLabelText('Date')
    expect(date).toHaveValue(todayIso())
    await user.clear(date)
    await user.type(date, '2026-11-05')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Lunch')
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '2500')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))
    expect(await screen.findByText('Transaction created.')).toBeInTheDocument()

    await router.navigate('/transactions/new')
    await vi.waitFor(() => expect(screen.getByLabelText('Date')).toHaveValue('2026-11-05'))
  })

  it('asks the exchange rate only for an account in another currency', async () => {
    mockBackend()
    const user = userEvent.setup()
    await renderAt('/transactions/new?accountId=2')

    expect(await screen.findByRole('combobox', { name: 'Account' })).toHaveValue('2')
    expect(screen.getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount (USD)' })).toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Account' }), '1')

    expect(screen.queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
  })

  it('fills in the amount in the base currency from the rate, and again when the amount changes', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/transactions/new?accountId=2')

    const amount = await screen.findByRole('textbox', { name: 'Amount (USD)' })
    const rate = screen.getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })
    const base = screen.getByRole('textbox', { name: 'Amount in CRC' })
    await user.type(amount, '120')
    await user.type(rate, '510.25')
    expect(base).toHaveValue('61,230.0000')
    await user.clear(amount)
    await user.type(amount, '3')
    expect(base).toHaveValue('1,530.7500')
    // Typing the base amount fills in the rate, rounded to 6 decimals.
    await user.clear(base)
    await user.type(base, '10')
    expect(rate).toHaveValue('3.333333')

    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Taxi')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))
    await vi.waitFor(() => expect(posts(requests)).toHaveLength(1))
    expect(posts(requests)[0].body).toMatchObject({ amount: '3', exchangeRate: '3.333333' })
    expect(posts(requests)[0].body).not.toHaveProperty('baseAmount')
  })

  it('from one account, shows the account as a label that cannot change, and records in it', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/accounts/2/transactions/new')

    expect(await screen.findByText('Visa · USD')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Account' })).not.toBeInTheDocument()
    expect(requests.some(({ url }) => url.pathname.endsWith('/accounts'))).toBe(false)
    expect(screen.getByRole('link', { name: 'Back to transactions of Visa' })).toHaveAttribute(
      'href',
      '/accounts/2/transactions',
    )
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Hotel')
    await user.type(screen.getByRole('textbox', { name: 'Amount (USD)' }), '120')
    await user.type(screen.getByRole('textbox', { name: 'Exchange rate (USD to CRC)' }), '510.25')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))

    expect(await screen.findByText('Transaction created.')).toBeInTheDocument()
    // Back to that account's transactions, not the general list.
    expect(router.state.location.pathname).toBe('/accounts/2/transactions')
    expect(posts(requests)[0].body).toMatchObject({ accountId: 2, amount: '120', exchangeRate: '510.25' })
  })

  it('returns to the list it was opened from, with its filters', async () => {
    mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transactions/new?accountId=1', '/transactions?status=PENDING&page=2')

    await user.type(await screen.findByRole('textbox', { name: 'Description' }), 'Lunch')
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '2500')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))

    expect(await screen.findByText('Transaction created.')).toBeInTheDocument()
    expect(router.state.location.pathname + router.state.location.search).toBe(
      '/transactions?status=PENDING&page=2&created',
    )
  })

  it('offers no closed category, and only the choosable statuses', async () => {
    mockBackend()

    await renderAt('/transactions/new')

    const category = await screen.findByRole('combobox', { name: 'Category' })
    expect(suggestions(category)).toContain('Home › Furniture › Room › Bed')
    expect(suggestions(category).filter((label) => label.includes('Old'))).toEqual([])
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('PENDING')
    expect(screen.queryByRole('option', { name: 'Initial' })).not.toBeInTheDocument()
  })

  it('sends the bank details, and retries with the same idempotency key', async () => {
    let attempts = 0
    const requests = mockBackend(() =>
      attempts++ === 0
        ? jsonResponse(409, { status: 409, code: 'conflict.data', requestId: 'req-409' })
        : jsonResponse(201, created),
    )
    const user = userEvent.setup()
    await renderAt('/transactions/new?accountId=2')

    await user.type(await screen.findByRole('textbox', { name: 'Description' }), 'Hotel')
    await user.type(screen.getByRole('textbox', { name: 'Amount (USD)' }), '120')
    await user.type(screen.getByRole('textbox', { name: 'Exchange rate (USD to CRC)' }), '510.25')
    await user.click(screen.getByText('Bank details'))
    await user.type(screen.getByRole('textbox', { name: 'Bank reference' }), 'REF-9')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))
    expect(await screen.findByText(/req-409/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))

    expect(await screen.findByText('Transaction created.')).toBeInTheDocument()
    const [first, retry] = posts(requests)
    expect(first.body).toMatchObject({
      accountId: 2,
      amount: '120',
      exchangeRate: '510.25',
      bankReference: 'REF-9',
    })
    expect(retry.headers.get('Idempotency-Key')).toBe(first.headers.get('Idempotency-Key'))
  })

  it('shows field errors next to their field, and refusals with their message', async () => {
    let attempts = 0
    mockBackend(() =>
      attempts++ === 0
        ? jsonResponse(400, {
            status: 400,
            code: 'request.validation',
            requestId: 'req-400',
            errors: { amount: { code: 'Positive', message: 'must be greater than 0' } },
          })
        : jsonResponse(422, {
            status: 422,
            code: 'account.inactive',
            args: { accountId: 1 },
            requestId: 'req-422',
          }),
    )
    const user = userEvent.setup()
    await renderAt('/transactions/new?accountId=1')

    await user.type(await screen.findByRole('textbox', { name: 'Description' }), 'Lunch')
    const amount = screen.getByRole('textbox', { name: 'Amount (CRC)' })
    await user.type(amount, '0')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))
    await vi.waitFor(() => expect(amount).toHaveAccessibleDescription(/Must be greater than 0/))
    expect(amount).toBeInvalid()

    await user.click(screen.getByRole('button', { name: 'Save transaction' }))
    expect(await screen.findByText(/The account is closed/)).toBeInTheDocument()
  })
})
