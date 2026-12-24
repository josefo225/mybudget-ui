import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import type { Account } from '../accounts/types.ts'
import { formatDate, formatFlowAmount } from '../money/format.ts'
import { routes } from '../routes.tsx'
import { asShown, baseCurrencySetting, currencies, jsonResponse, mockApiRequests } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { suggestions, testTree } from '../test/categories.ts'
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
const visa: Account = {
  ...savings,
  id: 2,
  name: 'Visa',
  currency: USD,
  accountType: 'CREDIT_CARD',
  active: false,
}

function transaction(fields: Partial<Transaction>): Transaction {
  return {
    id: 1,
    date: '2026-12-20',
    account: { id: savings.id, name: savings.name, currency: savings.currency },
    description: 'Lunch',
    type: 'OUTFLOW',
    amount: '2500.50',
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

const lunch = transaction({ bankReference: 'REF-123' })
const salary = transaction({
  id: 2,
  date: '2026-12-15',
  description: 'Salary',
  type: 'INFLOW',
  amount: '850000.00',
  category: null,
  status: 'RECONCILED',
})
const cardPayment = transaction({
  id: 3,
  description: 'Card payment',
  amount: '100.00',
  account: { id: visa.id, name: visa.name, currency: visa.currency },
  type: 'INFLOW',
  category: null,
  status: 'PROJECTED',
  transferTransactionId: 4,
})

function pageOf(content: Transaction[], number = 0, totalPages = 1) {
  return { content, page: { size: 20, number, totalElements: content.length + number * 20, totalPages } }
}

/** A fake backend: the base currency is set; `/transactions` answers what `list` gives for the URL. */
function mockBackend(list: (url: URL) => unknown = () => pageOf([lunch, salary, cardPayment])) {
  return mockApiRequests(({ url }) => {
    const { pathname } = url
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/accounts'))
      return { content: [savings, visa], page: { size: 100, number: 0, totalElements: 2, totalPages: 1 } }
    if (pathname.endsWith('/categories')) return testTree()
    if (pathname.endsWith('/transactions')) return list(url)
    return {}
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

describe('transactions list', () => {
  it('asks for every transaction, and the choices of the filters', async () => {
    const requests = mockBackend()

    await renderAt('/transactions')

    expect(await screen.findByRole('heading', { level: 1, name: 'Transactions' })).toBeInTheDocument()
    expect(lastQuery(requests)).toBe('')
    const accounts = requests.find(({ url }) => url.pathname.endsWith('/accounts'))
    expect(accounts?.url.searchParams.toString()).toBe('size=100')
    expect(screen.getByRole('option', { name: 'Visa (closed)' })).toBeInTheDocument()
    const category = screen.getByRole('combobox', { name: 'Category' })
    expect(suggestions(category)).toContain('Home › Furniture › Room')
    expect(suggestions(category)).toContain('Old (closed)')
    const status = screen.getByRole('combobox', { name: 'Status' })
    expect(
      within(status)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Any status', 'Planned', 'Pending', 'Reconciled'])
  })

  it('links each transaction to its page, and a new one to the account filtered by', async () => {
    mockBackend()

    await renderAt('/transactions?accountId=2')

    expect(await screen.findByRole('link', { name: 'Lunch' })).toHaveAttribute('href', '/transactions/1')
    expect(screen.getByRole('link', { name: 'New transaction' })).toHaveAttribute(
      'href',
      '/transactions/new?accountId=2',
    )
    expect(screen.getByRole('link', { name: 'New transfer' })).toHaveAttribute('href', '/transfers/new')
  })

  it('shows each transaction with its date, account, category, status and signed amount', async () => {
    mockBackend()

    await renderAt('/transactions')

    const table = await screen.findByRole('table', { name: 'Transactions' })
    const [, lunchRow, salaryRow] = within(table).getAllByRole('row')
    expect(within(lunchRow).getByText(asShown(formatDate('2026-12-20')))).toBeInTheDocument()
    expect(lunchRow).toHaveTextContent('Lunch')
    expect(lunchRow).toHaveTextContent('REF-123')
    expect(lunchRow).toHaveTextContent('Savings')
    expect(lunchRow).toHaveTextContent('Groceries')
    expect(within(lunchRow).getByText('Pending')).toBeInTheDocument()
    expect(
      within(lunchRow).getByText(asShown(formatFlowAmount('2500.50', 'OUTFLOW', CRC))),
    ).toBeInTheDocument()
    expect(
      within(salaryRow).getByText(asShown(formatFlowAmount('850000.00', 'INFLOW', CRC))),
    ).toBeInTheDocument()
    expect(within(salaryRow).getByText('Reconciled')).toBeInTheDocument()
    expect(salaryRow).toHaveTextContent('—')
    expect(within(salaryRow).queryByText(/Transfer/)).not.toBeInTheDocument()
  })

  it('marks each side of a transfer, with the code of a shared symbol', async () => {
    mockBackend()

    await renderAt('/transactions')

    const row = (await screen.findAllByRole('row'))[3]
    expect(within(row).getByText('Transfer in')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Card payment' })).toHaveAttribute('href', '/transfers/3')
    expect(within(row).getByText('Planned')).toBeInTheDocument()
    expect(
      within(row).getByText(asShown(formatFlowAmount('100.00', 'INFLOW', USD, { withCode: true }))),
    ).toBeInTheDocument()
  })

  it('sends the filters and page of the URL', async () => {
    const requests = mockBackend()

    await renderAt(
      '/transactions?accountId=1&categoryId=3&type=OUTFLOW&status=PENDING&dateFrom=2026-12-01&dateTo=2026-12-31&description=lun&page=2',
    )

    await screen.findByRole('table', { name: 'Transactions' })
    expect(lastQuery(requests)).toBe(
      'accountId=1&categoryId=3&type=OUTFLOW&status=PENDING&dateFrom=2026-12-01&dateTo=2026-12-31&description=lun&page=2',
    )
    expect(screen.getByRole('combobox', { name: 'Account' })).toHaveValue('1')
    expect(screen.getByLabelText('From')).toHaveValue('2026-12-01')
  })

  it('reloads from the first page as soon as a select changes, leaving empty filters out', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transactions?page=3')

    const account = await screen.findByRole('combobox', { name: 'Account' })
    await user.selectOptions(account, '2')
    await vi.waitFor(() => expect(router.state.location.search).toBe('?accountId=2'))
    // The new URL redraws the filters: use the new form.
    await vi.waitFor(() => expect(screen.getByRole('combobox', { name: 'Account' })).not.toBe(account))

    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'RECONCILED')
    await vi.waitFor(() => expect(lastQuery(requests)).toBe('accountId=2&status=RECONCILED'))
  })

  it('shows only uncategorized transactions, without a category to choose', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transactions?categoryId=3')

    await user.click(await screen.findByRole('checkbox', { name: 'Uncategorized' }))

    await vi.waitFor(() => expect(router.state.location.search).toBe('?uncategorized=true'))
    await vi.waitFor(() => expect(lastQuery(requests)).toBe('uncategorized=true'))
    await vi.waitFor(() => expect(screen.getByRole('combobox', { name: 'Category' })).toBeDisabled())
  })

  it('filters by a category found by typing, and stops when the field is emptied', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transactions?page=2')

    const category = await screen.findByRole('combobox', { name: 'Category' })
    // "Home" and "Home › Furniture" have subcategories: typing them doesn't search yet.
    await user.type(category, 'Home › Furniture')
    expect(router.state.location.search).toBe('?page=2')
    await user.type(category, ' › Room › Bed')

    await vi.waitFor(() => expect(router.state.location.search).toBe('?categoryId=6'))
    await vi.waitFor(() => expect(lastQuery(requests)).toBe('categoryId=6'))
    // The form starts again with the new URL: use the new field (the old one holds the same text).
    await vi.waitFor(() => expect(screen.getByRole('combobox', { name: 'Category' })).not.toBe(category))
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveValue('Home › Furniture › Room › Bed')

    await user.clear(screen.getByRole('combobox', { name: 'Category' }))
    await vi.waitFor(() => expect(router.state.location.search).toBe(''))
    await vi.waitFor(() => expect(lastQuery(requests)).toBe(''))
  })

  it('filters by a category with subcategories when leaving the field', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transactions')

    await user.type(await screen.findByRole('combobox', { name: 'Category' }), 'Home')
    expect(router.state.location.search).toBe('')
    await user.tab()

    await vi.waitFor(() => expect(router.state.location.search).toBe('?categoryId=3'))
    await vi.waitFor(() => expect(lastQuery(requests)).toBe('categoryId=3'))
  })

  it('shows the category of the URL, closed ones marked', async () => {
    mockBackend()

    await renderAt('/transactions?categoryId=7')

    expect(await screen.findByRole('combobox', { name: 'Category' })).toHaveValue('Old (closed)')
  })

  it('searches the description and dates only with the Search button', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/transactions')

    await user.type(await screen.findByRole('searchbox', { name: 'Description' }), 'lunch')
    await user.type(screen.getByLabelText('From'), '2026-12-01')
    expect(router.state.location.search).toBe('')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await vi.waitFor(() =>
      expect(router.state.location.search).toBe('?dateFrom=2026-12-01&description=lunch'),
    )
    await vi.waitFor(() => expect(lastQuery(requests)).toBe('dateFrom=2026-12-01&description=lunch'))
  })

  it('pages through the list', async () => {
    mockBackend((url) => pageOf([lunch], Number(url.searchParams.get('page') ?? 0), 3))
    const user = userEvent.setup()
    const router = await renderAt('/transactions?type=OUTFLOW')

    expect(await screen.findByText(/Page 1 of 3/)).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Next' }))

    await vi.waitFor(() => expect(router.state.location.search).toBe('?type=OUTFLOW&page=1'))
    expect(await screen.findByText(/Page 2 of 3/)).toBeInTheDocument()
  })

  it('says when there are no transactions yet', async () => {
    mockBackend(() => pageOf([]))

    await renderAt('/transactions')

    expect(await screen.findByText('No transactions yet.')).toBeInTheDocument()
  })

  it('says when no transaction matches the filters', async () => {
    mockBackend(() => pageOf([]))

    await renderAt('/transactions?status=PROJECTED')

    expect(await screen.findByText('No transactions match these filters.')).toBeInTheDocument()
  })

  it('shows an API error with its error id', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBackend(() =>
      jsonResponse(400, { status: 400, code: 'request.invalid', requestId: 'req-400', detail: 'Bad date' }),
    )

    await renderAt('/transactions?dateFrom=nope')

    expect(await screen.findByText(/req-400/)).toBeInTheDocument()
  })
})
