import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { formatAmount } from '../money/format.ts'
import { routes } from '../routes.tsx'
import {
  asShown,
  baseCurrencySetting,
  currencies,
  emptyPage,
  jsonResponse,
  mockApiRequests,
} from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { Account } from './types.ts'

const [CRC, , USD] = currencies

function account(fields: Partial<Account>): Account {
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

const savings = account({})
const visa = account({
  id: 2,
  name: 'Visa',
  currency: USD,
  accountType: 'CREDIT_CARD',
  bank: 'Bank B',
  balance: '-320.50',
})
const wallet = account({
  id: 3,
  name: 'Wallet',
  accountType: 'CASH',
  bank: null,
  active: false,
  balance: '0.00',
})

function pageOf(content: Account[], number = 0, totalPages = 1) {
  return { content, page: { size: 20, number, totalElements: content.length + number * 20, totalPages } }
}

/** A fake backend: the base currency is set; `/accounts` answers what `accounts` gives for the URL. */
function mockBackend(accounts: (url: URL) => unknown = () => pageOf([savings, visa])) {
  return mockApiRequests(({ url }) => {
    if (url.pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (url.pathname.endsWith('/currencies')) return currencies
    if (url.pathname.endsWith('/accounts')) return accounts(url)
    return {}
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const accountRequests = (requests: ReturnType<typeof mockBackend>) =>
  requests.filter((request) => request.url.pathname.endsWith('/accounts'))
const lastAccountQuery = (requests: ReturnType<typeof mockBackend>) =>
  accountRequests(requests).at(-1)?.url.searchParams.toString()

describe('accounts list', () => {
  it('opens on the home page with the open accounts and the money there is now', async () => {
    const requests = mockBackend()

    const router = await renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Accounts' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/accounts')
    expect(lastAccountQuery(requests)).toBe('active=true&includeProjected=false')
    expect(screen.getByText(/without planned transactions/)).toBeInTheDocument()
  })

  it('links each account to its page and offers a new one, keeping the list to come back to', async () => {
    mockBackend()
    const user = userEvent.setup()

    await renderAt('/accounts?name=sav')

    expect(await screen.findByRole('link', { name: 'New account' })).toHaveAttribute('href', '/accounts/new')
    expect(screen.getByRole('link', { name: 'Visa' })).toHaveAttribute('href', '/accounts/2')
    expect(screen.getByRole('link', { name: 'See transactions of Visa' })).toHaveAttribute(
      'href',
      '/accounts/2/transactions',
    )
    await user.click(screen.getByRole('link', { name: 'New account' }))
    expect(await screen.findByRole('link', { name: 'Back to accounts' })).toHaveAttribute(
      'href',
      '/accounts?name=sav',
    )
  })

  it('shows each account with its type, bank, currency, status and balance', async () => {
    mockBackend(() => pageOf([savings, wallet]))

    await renderAt('/accounts?active=any')

    const table = await screen.findByRole('table', { name: 'Accounts' })
    const [, savingsRow, walletRow] = within(table).getAllByRole('row')
    expect(savingsRow).toHaveTextContent('Savings')
    expect(savingsRow).toHaveTextContent('Bank A')
    expect(savingsRow).toHaveTextContent('CRC')
    expect(within(savingsRow).getByText('Open')).toBeInTheDocument()
    expect(within(savingsRow).getByText(asShown(formatAmount('1250000.00', CRC)))).toBeInTheDocument()
    expect(walletRow).toHaveTextContent('Cash')
    expect(walletRow).toHaveTextContent('—')
    expect(within(walletRow).getByText('Closed')).toBeInTheDocument()
  })

  it('shows a credit card debt as owed, with the code of a shared symbol', async () => {
    mockBackend(() => pageOf([visa]))

    await renderAt('/accounts')

    const row = (await screen.findAllByRole('row'))[1]
    expect(
      within(row).getByText(asShown(formatAmount('320.50', USD, { withCode: true }))),
    ).toBeInTheDocument()
    expect(within(row).getByText('owed')).toBeInTheDocument()
  })

  it('sends the filters, sorting and paging of the URL', async () => {
    const requests = mockBackend()

    await renderAt('/accounts?name=sav&active=false&includeProjected=true&sort=bank,desc&page=2&size=50')

    await screen.findByRole('table', { name: 'Accounts' })
    expect(lastAccountQuery(requests)).toBe(
      'active=false&includeProjected=true&name=sav&page=2&size=50&sort=bank%2Cdesc',
    )
    expect(screen.getByText(/including planned transactions/)).toBeInTheDocument()
  })

  it('sends "any status" as no filter', async () => {
    const requests = mockBackend()

    await renderAt('/accounts?active=any')

    await screen.findByRole('table', { name: 'Accounts' })
    expect(lastAccountQuery(requests)).toBe('includeProjected=false')
  })

  it('reloads as soon as the status or the planned choice changes', async () => {
    const requests = mockBackend()
    const router = await renderAt('/accounts')
    const user = userEvent.setup()

    const status = await screen.findByRole('combobox', { name: 'Status' })
    await user.selectOptions(status, 'false')
    await vi.waitFor(() => expect(router.state.location.search).toContain('active=false'))
    // The new URL redraws the filters: use the new form.
    await vi.waitFor(() => expect(screen.getByRole('combobox', { name: 'Status' })).not.toBe(status))

    await user.click(screen.getByRole('checkbox', { name: 'Include planned transactions' }))
    await vi.waitFor(() => expect(router.state.location.search).toContain('includeProjected=true'))
    await vi.waitFor(() => expect(lastAccountQuery(requests)).toBe('active=false&includeProjected=true'))
  })

  it('searches by name with the Search button, from the first page', async () => {
    mockBackend()
    const router = await renderAt('/accounts?page=3')
    const user = userEvent.setup()

    await user.type(await screen.findByRole('searchbox', { name: 'Name' }), 'visa')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await vi.waitFor(() => expect(router.state.location.search).toBe('?name=visa&active=true'))
  })

  it('sorts by a column, and reverses on a second click', async () => {
    mockBackend()
    const router = await renderAt('/accounts')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'Type' }))
    await vi.waitFor(() => expect(router.state.location.search).toBe('?sort=accountType%2Casc'))
    await vi.waitFor(() =>
      expect(screen.getByRole('columnheader', { name: /Type/ })).toHaveAttribute('aria-sort', 'ascending'),
    )

    await user.click(screen.getByRole('link', { name: /Type/ }))
    await vi.waitFor(() => expect(router.state.location.search).toBe('?sort=accountType%2Cdesc'))
  })

  it('pages through the list', async () => {
    mockBackend((url) => pageOf([savings], Number(url.searchParams.get('page') ?? 0), 3))
    const router = await renderAt('/accounts')
    const user = userEvent.setup()

    expect(await screen.findByText(/Page 1 of 3/)).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Next' }))

    await vi.waitFor(() => expect(router.state.location.search).toBe('?page=1'))
    expect(await screen.findByText(/Page 2 of 3/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Previous' })).toBeInTheDocument()
  })

  it('says when there are no open accounts', async () => {
    mockBackend(() => emptyPage)

    await renderAt('/accounts')

    expect(await screen.findByText('You have no open accounts.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('says when nothing matches the filters', async () => {
    mockBackend(() => emptyPage)

    await renderAt('/accounts?name=zzz')

    expect(await screen.findByText('No accounts match these filters.')).toBeInTheDocument()
  })

  it('shows the error page with its error id when the list cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBackend(() =>
      jsonResponse(400, { code: 'request.invalidSort', args: { property: 'balance' }, requestId: 'req-7' }),
    )

    await renderAt('/accounts?sort=balance')

    expect(await screen.findByRole('alert')).toHaveTextContent('The list cannot be sorted by "balance".')
    expect(screen.getByRole('alert')).toHaveTextContent('Error id: req-7')
  })
})
