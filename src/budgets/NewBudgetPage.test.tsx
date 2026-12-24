import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import {
  baseCurrencySetting,
  currencies,
  jsonResponse,
  mockApiRequests,
  type ApiRequest,
} from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { findLine, line, testBudget, testProgress } from '../test/budgets.ts'
import { suggestions, testTree } from '../test/categories.ts'

const created = testBudget({ id: 9, name: 'Groceries plan' })

/** A fake backend: the base currency is set; `POST /budgets` answers what `create` gives. */
function mockBackend(create: (request: ApiRequest) => unknown = () => jsonResponse(201, created)) {
  return mockApiRequests((request) => {
    const { pathname, searchParams } = request.url
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return testTree()
    if (pathname.endsWith('/budgets') && request.method === 'POST') return create(request)
    if (pathname.endsWith('/budgets/9')) return created
    if (pathname.endsWith('/budgets/9/progress')) return testProgress(searchParams.get('startDate') ?? '')
    return {}
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const problem = (status: number, body: Record<string, unknown>) =>
  jsonResponse(status, { status, requestId: `req-${status}`, args: {}, ...body })

describe('new budget page', () => {
  it('creates a budget with several categories, then opens its page', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/budgets/new')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Groceries plan')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Period' }), 'WEEKLY')
    await user.type(line(1).getByRole('combobox', { name: 'Category' }), 'Food › Groceries')
    expect(line(1).getByRole('combobox', { name: 'Type' })).toHaveValue('OUTFLOW')
    await user.selectOptions(line(1).getByRole('combobox', { name: 'Type' }), 'Money in')
    await user.type(line(1).getByRole('textbox', { name: 'Planned amount (CRC)' }), '1500.5')
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    await user.type(line(2).getByRole('combobox', { name: 'Category' }), 'Home › Furniture › Room › Bed')
    await user.type(line(2).getByRole('textbox', { name: 'Planned amount (CRC)' }), '200')
    await user.click(screen.getByRole('button', { name: 'Create budget' }))

    expect(await screen.findByText('Budget Groceries plan created.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/budgets/9')
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      name: 'Groceries plan',
      period: 'WEEKLY',
      categories: [
        { categoryId: 2, type: 'INFLOW', currencyCode: 'CRC', amount: '1500.5' },
        { categoryId: 6, type: 'OUTFLOW', currencyCode: 'CRC', amount: '200' },
      ],
    })
  })

  it('suggests open categories only, leaving out those a chosen one already covers', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/budgets/new')

    const first = (await findLine(1)).getByRole('combobox', { name: 'Category' })
    expect(requests.find(({ url }) => url.pathname.endsWith('/categories'))?.url.search).toBe('?active=true')
    expect(suggestions(first)).not.toContain('Old')
    expect(line(1).getByRole('button', { name: 'Remove' })).toBeDisabled()
    await user.type(first, 'Home › Furniture')
    await user.click(screen.getByRole('button', { name: 'Add category' }))

    expect(suggestions(line(2).getByRole('combobox', { name: 'Category' }))).toEqual([
      'Food',
      'Food › Groceries',
    ])

    await user.click(line(1).getByRole('button', { name: 'Remove' }))
    expect(line(1).getByRole('combobox', { name: 'Category' })).toHaveValue('')
    expect(screen.queryByRole('group', { name: 'Category line 2' })).not.toBeInTheDocument()
  })

  it('shows a field error next to its category line', async () => {
    mockBackend(() =>
      problem(400, {
        code: 'request.validation',
        errors: { 'categories[0].amount': { code: 'Positive', message: 'must be greater than 0' } },
      }),
    )
    const user = userEvent.setup()
    await renderAt('/budgets/new')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Home')
    await user.type(line(1).getByRole('combobox', { name: 'Category' }), 'Food')
    await user.type(line(1).getByRole('textbox', { name: 'Planned amount (CRC)' }), '0')
    await user.click(screen.getByRole('button', { name: 'Create budget' }))

    const amount = line(1).getByRole('textbox', { name: 'Planned amount (CRC)' })
    await vi.waitFor(() =>
      expect(amount).toHaveAccessibleDescription(expect.stringContaining('Must be greater than 0.')),
    )
    expect(amount).toHaveAttribute('aria-invalid', 'true')
  })

  it('asks the exchange rate only for a line in another currency than the base one', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/budgets/new')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Gym')
    const currency = line(1).getByRole('combobox', { name: 'Currency' })
    expect(currency).toHaveValue('CRC')
    expect(line(1).queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    await user.type(line(1).getByRole('combobox', { name: 'Category' }), 'Food')
    await user.selectOptions(currency, 'USD')
    await user.type(line(1).getByRole('textbox', { name: 'Planned amount (USD)' }), '40')
    await user.type(line(1).getByRole('textbox', { name: 'Exchange rate (USD to CRC)' }), '510')
    const base = line(1).getByRole('textbox', { name: 'Planned amount in CRC' })
    expect(base).toHaveValue('20,400.0000')
    expect(base).toHaveAccessibleDescription(
      'Type the rate or the amount in CRC: each fills in the other. Only the rate is saved; the amount in CRC is then calculated from it.',
    )
    expect(screen.queryByText(/each fills in the other/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    await user.type(line(2).getByRole('combobox', { name: 'Category' }), 'Home')
    await user.type(line(2).getByRole('textbox', { name: 'Planned amount (CRC)' }), '1000')
    await user.click(screen.getByRole('button', { name: 'Create budget' }))

    expect(await screen.findByText('Budget Groceries plan created.')).toBeInTheDocument()
    expect(requests.find((request) => request.method === 'POST')?.body).toMatchObject({
      categories: [
        { categoryId: 1, type: 'OUTFLOW', currencyCode: 'USD', amount: '40', exchangeRate: '510' },
        { categoryId: 3, type: 'OUTFLOW', currencyCode: 'CRC', amount: '1000' },
      ],
    })
    const body = requests.find((request) => request.method === 'POST')?.body
    expect(JSON.stringify(body)).not.toContain('"exchangeRate":""')
  })

  it("starts a line changed to the usual rate's currency with that rate, sending only the lines' rates", async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/budgets/new')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Gym')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Currency of the usual rate' }), 'USD')
    await user.type(screen.getByRole('textbox', { name: 'Usual exchange rate (USD to CRC)' }), '510')
    await user.type(line(1).getByRole('combobox', { name: 'Category' }), 'Food')
    await user.type(line(1).getByRole('textbox', { name: 'Planned amount (CRC)' }), '40')
    await user.selectOptions(line(1).getByRole('combobox', { name: 'Currency' }), 'USD')

    expect(line(1).getByRole('textbox', { name: 'Planned amount (USD)' })).toHaveValue('40')
    expect(line(1).getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })).toHaveValue('510')
    expect(line(1).getByRole('textbox', { name: 'Planned amount in CRC' })).toHaveValue('20,400.0000')
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    await user.type(line(2).getByRole('combobox', { name: 'Category' }), 'Home')
    await user.selectOptions(line(2).getByRole('combobox', { name: 'Currency' }), 'MXN')
    expect(line(2).getByRole('textbox', { name: 'Exchange rate (MXN to CRC)' })).toHaveValue('')
    await user.type(line(2).getByRole('textbox', { name: 'Exchange rate (MXN to CRC)' }), '30')
    await user.type(line(2).getByRole('textbox', { name: 'Planned amount (MXN)' }), '100')
    await user.click(screen.getByRole('button', { name: 'Create budget' }))

    expect(await screen.findByText('Budget Groceries plan created.')).toBeInTheDocument()
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      name: 'Gym',
      period: 'MONTHLY',
      categories: [
        { categoryId: 1, type: 'OUTFLOW', currencyCode: 'USD', amount: '40', exchangeRate: '510' },
        { categoryId: 3, type: 'OUTFLOW', currencyCode: 'MXN', amount: '100', exchangeRate: '30' },
      ],
    })
  })

  it('says when a line in another currency has no exchange rate', async () => {
    mockBackend(() =>
      problem(422, { code: 'budget.exchangeRateRequired', args: { categoryId: 1, currencyCode: 'USD' } }),
    )
    const user = userEvent.setup()
    await renderAt('/budgets/new')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Gym')
    await user.type(line(1).getByRole('combobox', { name: 'Category' }), 'Food')
    await user.type(line(1).getByRole('textbox', { name: 'Planned amount (CRC)' }), '10')
    await user.click(screen.getByRole('button', { name: 'Create budget' }))

    expect(
      await screen.findByText(
        'A category is planned in USD, not your base currency: type its exchange rate (category id 1).',
      ),
    ).toBeInTheDocument()
  })

  it('says when the name is taken', async () => {
    mockBackend(() => problem(422, { code: 'budget.nameTaken', args: { name: 'Home' } }))
    const user = userEvent.setup()
    await renderAt('/budgets/new')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Home')
    await user.type(line(1).getByRole('combobox', { name: 'Category' }), 'Food')
    await user.type(line(1).getByRole('textbox', { name: 'Planned amount (CRC)' }), '10')
    await user.click(screen.getByRole('button', { name: 'Create budget' }))

    expect(
      await screen.findByText('Another budget is already called "Home" (closed ones count too).'),
    ).toBeInTheDocument()
    expect(screen.getByText('Error id: req-422')).toBeInTheDocument()
  })
})
