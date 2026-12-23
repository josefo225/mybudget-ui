import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { formatAmount, todayIso } from '../money/format.ts'
import { routes } from '../routes.tsx'
import { asShown, currencies, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { mockBudgetBackend, testProgress } from '../test/budgets.ts'
import { suggestedStart } from './period.ts'

const crc = currencies[0]

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const progressRequests = (requests: ApiRequest[]) =>
  requests.filter(({ url }) => url.pathname.endsWith('/progress'))
const shown = (amount: string) => asShown(formatAmount(amount, crc))

describe('budget page', () => {
  it('shows the budget and its progress from the suggested start date', async () => {
    const requests = mockBudgetBackend()

    await renderAt('/budgets/1')

    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument()
    const details = screen.getAllByRole('definition')
    expect(details[0]).toHaveTextContent('Monthly')
    expect(details[1]).toHaveTextContent(shown('0.0000'))
    expect(details[2]).toHaveTextContent(shown('650.0000'))
    expect(details[3]).toHaveTextContent(shown('-650.0000'))
    expect(details[4]).toHaveTextContent('Open')
    expect(screen.getByRole('link', { name: 'Edit budget' })).toHaveAttribute('href', '/budgets/1/edit')
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
    const start = suggestedStart('MONTHLY', todayIso())
    expect(progressRequests(requests)[0].url.searchParams.toString()).toBe(
      `startDate=${start}&includeProjected=false`,
    )
    expect(screen.getByLabelText('Start date')).toHaveValue(start)

    const table = screen.getByRole('table', { name: 'Money out' })
    expect(within(table).getByRole('columnheader', { name: 'Spent' })).toBeInTheDocument()
    const food = within(table).getByRole('row', { name: /Food/ })
    expect(food).toHaveTextContent(shown('520.0000'))
    expect(food).toHaveTextContent(shown('-20.0000'))
    expect(food).toHaveTextContent('Over budget')
    // A subcategory shows after its parent's name, as the backend writes it.
    expect(within(table).getByRole('rowheader', { name: 'Home > Furniture' })).toBeInTheDocument()
    const total = within(table).getByRole('row', { name: /Total/ })
    expect(total).toHaveTextContent(shown('560.0000'))
    expect(total).toHaveTextContent('Under budget')
    expect(screen.queryByRole('table', { name: 'Money in' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Actual balance/)).not.toBeInTheDocument()
  })

  it('shows money in apart, with its own status texts, and the balance', async () => {
    mockBudgetBackend({
      progress: (startDate) =>
        testProgress(startDate, {
          inflow: { planned: '2000.0000', actual: '2100.0000', remaining: '-100.0000', status: 'OVER' },
          balance: { planned: '1350.0000', actual: '1540.0000' },
          categories: [
            ...testProgress(startDate).categories,
            {
              category: { id: 8, name: 'Salary' },
              fullName: 'Salary',
              type: 'INFLOW',
              currency: currencies[2],
              amount: '4.0000',
              planned: '2000.0000',
              actual: '2100.0000',
              remaining: '-100.0000',
              status: 'OVER',
            },
          ],
        }),
    })

    await renderAt('/budgets/1')

    const moneyIn = await screen.findByRole('table', { name: 'Money in' })
    expect(within(moneyIn).getByRole('columnheader', { name: 'Received' })).toBeInTheDocument()
    expect(within(moneyIn).getAllByRole('row')).toHaveLength(3)
    const salary = within(moneyIn).getByRole('row', { name: /Salary/ })
    expect(salary).toHaveTextContent(shown('2100.0000'))
    expect(salary).toHaveTextContent('Above plan')
    const asWritten = asShown(formatAmount('4.0000', currencies[2], { withCode: true }))
    expect(within(salary).getByTitle(`Planned as ${asWritten}`)).toHaveTextContent(asWritten)
    expect(within(salary).queryByText(/Planned as/)).not.toBeInTheDocument()
    expect(
      within(screen.getByRole('table', { name: 'Money out' })).queryByTitle(/Planned as/),
    ).not.toBeInTheDocument()
    expect(within(moneyIn).getByRole('row', { name: /Total/ })).toHaveTextContent('Above plan')
    const moneyOut = screen.getByRole('table', { name: 'Money out' })
    expect(within(moneyOut).queryByRole('row', { name: /Salary/ })).not.toBeInTheDocument()
    expect(screen.getByText('Planned balance (in − out)').nextElementSibling).toHaveTextContent(
      shown('1350.0000'),
    )
    expect(screen.getByText('Actual balance (in − out)').nextElementSibling).toHaveTextContent(
      shown('1540.0000'),
    )
  })

  it('checks another period, with planned transactions when asked, keeping the start date', async () => {
    const requests = mockBudgetBackend()
    const user = userEvent.setup()
    const router = await renderAt('/budgets/1?startDate=2026-12-15')

    await screen.findByRole('table', { name: 'Money out' })
    expect(progressRequests(requests)[0].url.searchParams.get('startDate')).toBe('2026-12-15')
    await user.click(screen.getByRole('checkbox', { name: 'Include planned transactions' }))

    await vi.waitFor(() =>
      expect(router.state.location.search).toBe('?startDate=2026-12-15&includeProjected=true'),
    )
    await vi.waitFor(() =>
      expect(progressRequests(requests).at(-1)?.url.searchParams.get('includeProjected')).toBe('true'),
    )
  })

  it('shows the error page for a budget that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBudgetBackend()

    await renderAt('/budgets/99')

    expect(await screen.findByText('This budget does not exist (id 99).')).toBeInTheDocument()
  })
})
