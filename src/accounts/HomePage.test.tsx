import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { currencyName } from '../currencies/currencyName.ts'
import { formatAmount, formatRate } from '../money/format.ts'
import { routes } from '../routes.tsx'
import { asShown, baseCurrencySetting, currencies, mockApiRequests, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { AccountGroup, GroupedAccount } from './types.ts'

const [CRC, MXN, USD] = currencies

function account(fields: Partial<GroupedAccount> & Pick<GroupedAccount, 'id' | 'name'>): GroupedAccount {
  return {
    currency: CRC,
    accountType: 'BANK',
    bank: null,
    active: true,
    version: 0,
    balance: '0.0000',
    baseBalance: '0.0000',
    ...fields,
  }
}

const checking = account({
  id: 1,
  name: 'Checking',
  bank: 'BAC',
  balance: '1250000.0000',
  baseBalance: '1250000.0000',
})
const visa = account({
  id: 2,
  name: 'Visa',
  currency: USD,
  accountType: 'CREDIT_CARD',
  bank: 'BAC',
  balance: '-350.5000',
  baseBalance: '-178842.6250',
})
const dollars = account({
  id: 3,
  name: 'Dollars',
  currency: USD,
  bank: 'Bank B',
  balance: '100.0000',
  baseBalance: '51025.0000',
})
const pesos = account({
  id: 4,
  name: 'Pesos',
  currency: MXN,
  bank: 'Bank B',
  balance: '1700.0000',
  baseBalance: null,
})
const wallet = account({
  id: 5,
  name: 'Wallet',
  accountType: 'CASH',
  balance: '45000.0000',
  baseBalance: '45000.0000',
})

const usdRate = { currencyCode: 'USD', rate: '510.250000' }
const group = (fields: Partial<AccountGroup>): AccountGroup => ({
  bank: null,
  currency: null,
  total: null,
  baseTotal: null,
  baseTotalIncomplete: false,
  rates: [],
  accounts: [],
  ...fields,
})

const byBank: AccountGroup[] = [
  group({ bank: 'BAC', baseTotal: '1071157.3750', rates: [usdRate], accounts: [checking, visa] }),
  group({
    bank: 'Bank B',
    baseTotal: '51025.0000',
    baseTotalIncomplete: true,
    rates: [usdRate],
    accounts: [dollars, pesos],
  }),
  group({ baseTotal: '45000.0000', accounts: [wallet] }),
]

const byCurrency: AccountGroup[] = [
  group({ currency: CRC, total: '1295000.0000', baseTotal: '1295000.0000', accounts: [checking, wallet] }),
  group({ currency: MXN, total: '1700.0000', baseTotalIncomplete: true, accounts: [pesos] }),
  group({
    currency: USD,
    total: '-250.5000',
    baseTotal: '-127817.6250',
    rates: [usdRate],
    accounts: [dollars, visa],
  }),
]

/** A fake backend: the groups as asked (`by`), or none at all. */
function mockBackend({ empty = false } = {}) {
  return mockApiRequests((request) => {
    const { pathname, searchParams } = request.url
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/accounts/groups')) {
      if (empty) return []
      return searchParams.get('by') === 'CURRENCY' ? byCurrency : byBank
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

const groupsQuery = (requests: ApiRequest[]) =>
  requests.findLast(({ url }) => url.pathname.endsWith('/accounts/groups'))?.url.searchParams.toString()

const card = (name: string) => screen.getByRole('region', { name })
const approx = (amount: string) => `≈ ${asShown(formatAmount(amount, CRC))}`
const usdAt = `USD at ${formatRate('510.250000')}`

describe('home page', () => {
  it('groups the open accounts by bank by default, each bank with its total in the base currency', async () => {
    const requests = mockBackend()

    await renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument()
    expect(groupsQuery(requests)).toBe('by=BANK&active=true&includeProjected=false')
    expect(screen.getByRole('combobox', { name: 'Group by' })).toHaveValue('BANK')
    // In the backend's order, the accounts without a bank last.
    expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual([
      'BAC',
      'Bank B',
      'No bank',
    ])

    const bac = card('BAC')
    expect(within(bac).getByText(approx('1071157.3750'))).toBeInTheDocument()
    expect(within(bac).getByText(usdAt)).toBeInTheDocument()
    const visaRow = within(bac).getByRole('row', { name: /Visa/ })
    expect(visaRow).toHaveTextContent('Credit card')
    expect(visaRow).toHaveTextContent('owed')
    expect(within(visaRow).getByText(approx('-178842.6250'))).toBeInTheDocument()
    expect(within(bac).getByRole('columnheader', { name: 'In CRC' })).toBeInTheDocument()
    // A CRC account needs no conversion.
    expect(within(bac).getByRole('row', { name: /Checking/ })).not.toHaveTextContent('≈')
    expect(within(bac).getByRole('link', { name: 'Visa' })).toHaveAttribute('href', '/accounts/2')
    expect(within(bac).getByRole('link', { name: 'See transactions of Visa' })).toHaveAttribute(
      'href',
      '/accounts/2/transactions',
    )
    expect(within(card('No bank')).getByText(approx('45000.0000'))).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /New transaction/ })).not.toBeInTheDocument()
  })

  it('marks a total as incomplete when a currency has no rate yet', async () => {
    mockBackend()

    await renderAt('/')

    const bankB = await screen.findByRole('region', { name: 'Bank B' })
    // The total counts only Dollars (Pesos has no rate), so it shows the same as Dollars' row.
    expect(within(bankB).getAllByText(approx('51025.0000'))).toHaveLength(2)
    expect(within(bankB).getByText('Incomplete: no rate for MXN yet.')).toBeInTheDocument()
    expect(within(bankB).getByRole('row', { name: /Pesos/ })).toHaveTextContent('No rate yet')
  })

  it('groups by currency: each total in its currency, and approximately in the base one', async () => {
    const requests = mockBackend()

    await renderAt('/?by=CURRENCY')

    const usdName = `USD · ${currencyName(USD)}`
    const usd = await screen.findByRole('region', { name: usdName })
    expect(groupsQuery(requests)).toBe('by=CURRENCY&active=true&includeProjected=false')
    expect(screen.getByRole('combobox', { name: 'Group by' })).toHaveValue('CURRENCY')
    expect(
      within(usd).getByText(asShown(formatAmount('-250.5000', USD, { withCode: true }))),
    ).toBeInTheDocument()
    expect(within(usd).getByText(approx('-127817.6250'))).toBeInTheDocument()
    expect(within(usd).getByText(usdAt)).toBeInTheDocument()
    expect(within(usd).getByRole('row', { name: /Dollars/ })).toHaveTextContent('Bank B')
    expect(within(usd).queryByRole('columnheader', { name: 'In CRC' })).not.toBeInTheDocument()

    // The base currency's own total needs no conversion.
    const crc = card(`CRC · ${currencyName(CRC)}`)
    expect(within(crc).getByText(asShown(formatAmount('1295000.0000', CRC)))).toBeInTheDocument()
    expect(within(crc).queryByText(/≈/)).not.toBeInTheDocument()

    const mxn = card(`MXN · ${currencyName(MXN)}`)
    expect(within(mxn).getByText('No total yet: no rate for MXN.')).toBeInTheDocument()
  })

  it('changes the grouping and the planned transactions at once, in the URL', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Group by' }), 'CURRENCY')
    await vi.waitFor(() => expect(router.state.location.search).toBe('?by=CURRENCY'))
    await screen.findByRole('region', { name: `USD · ${currencyName(USD)}` })

    await user.click(screen.getByRole('checkbox', { name: 'Include planned transactions' }))
    await vi.waitFor(() => expect(router.state.location.search).toBe('?by=CURRENCY&includeProjected=true'))
    await vi.waitFor(() =>
      expect(groupsQuery(requests)).toBe('by=CURRENCY&active=true&includeProjected=true'),
    )
  })

  it('offers a new account when there are none', async () => {
    mockBackend({ empty: true })

    await renderAt('/')

    expect(await screen.findByText('You have no open accounts.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New account' })).toHaveAttribute('href', '/accounts/new')
  })
})
