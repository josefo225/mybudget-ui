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
import { suggestions, testBudget, testProgress } from '../test/budgets.ts'
import { testTree } from '../test/categories.ts'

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
    await user.type(screen.getByRole('combobox', { name: 'Category 1' }), 'Food › Groceries')
    expect(screen.getByRole('combobox', { name: 'Type 1' })).toHaveValue('OUTFLOW')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type 1' }), 'Money in')
    await user.type(screen.getByRole('textbox', { name: 'Planned amount 1 (CRC)' }), '1500.5')
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    await user.type(screen.getByRole('combobox', { name: 'Category 2' }), 'Home › Furniture › Room › Bed')
    await user.type(screen.getByRole('textbox', { name: 'Planned amount 2 (CRC)' }), '200')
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

    const first = await screen.findByRole('combobox', { name: 'Category 1' })
    expect(requests.find(({ url }) => url.pathname.endsWith('/categories'))?.url.search).toBe('?active=true')
    expect(suggestions(first)).not.toContain('Old')
    expect(screen.getByRole('button', { name: 'Remove category 1' })).toBeDisabled()
    await user.type(first, 'Home › Furniture')
    await user.click(screen.getByRole('button', { name: 'Add category' }))

    expect(suggestions(screen.getByRole('combobox', { name: 'Category 2' }))).toEqual([
      'Food',
      'Food › Groceries',
    ])

    await user.click(screen.getByRole('button', { name: 'Remove category 1' }))
    expect(screen.getByRole('combobox', { name: 'Category 1' })).toHaveValue('')
    expect(screen.queryByRole('combobox', { name: 'Category 2' })).not.toBeInTheDocument()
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
    await user.type(screen.getByRole('combobox', { name: 'Category 1' }), 'Food')
    await user.type(screen.getByRole('textbox', { name: 'Planned amount 1 (CRC)' }), '0')
    await user.click(screen.getByRole('button', { name: 'Create budget' }))

    const amount = screen.getByRole('textbox', { name: 'Planned amount 1 (CRC)' })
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
    const currency = screen.getByRole('combobox', { name: 'Currency 1' })
    expect(currency).toHaveValue('CRC')
    expect(screen.queryByRole('textbox', { name: /Exchange rate 1/ })).not.toBeInTheDocument()
    await user.type(screen.getByRole('combobox', { name: 'Category 1' }), 'Food')
    await user.selectOptions(currency, 'USD')
    await user.type(screen.getByRole('textbox', { name: 'Planned amount 1 (USD)' }), '40')
    await user.type(screen.getByRole('textbox', { name: 'Exchange rate 1 (USD to CRC)' }), '510')
    expect(screen.getByRole('textbox', { name: 'Planned amount 1 in CRC' })).toHaveValue('20,400.0000')
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    await user.type(screen.getByRole('combobox', { name: 'Category 2' }), 'Home')
    await user.type(screen.getByRole('textbox', { name: 'Planned amount 2 (CRC)' }), '1000')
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

  it('says when a line in another currency has no exchange rate', async () => {
    mockBackend(() =>
      problem(422, { code: 'budget.exchangeRateRequired', args: { categoryId: 1, currencyCode: 'USD' } }),
    )
    const user = userEvent.setup()
    await renderAt('/budgets/new')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Gym')
    await user.type(screen.getByRole('combobox', { name: 'Category 1' }), 'Food')
    await user.type(screen.getByRole('textbox', { name: 'Planned amount 1 (CRC)' }), '10')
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
    await user.type(screen.getByRole('combobox', { name: 'Category 1' }), 'Food')
    await user.type(screen.getByRole('textbox', { name: 'Planned amount 1 (CRC)' }), '10')
    await user.click(screen.getByRole('button', { name: 'Create budget' }))

    expect(
      await screen.findByText('Another budget is already called "Home" (closed ones count too).'),
    ).toBeInTheDocument()
    expect(screen.getByText('Error id: req-422')).toBeInTheDocument()
  })
})
