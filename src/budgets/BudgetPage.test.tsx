import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { formatAmount, todayIso } from '../money/format.ts'
import { routes } from '../routes.tsx'
import { asShown, currencies, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { mockBudgetBackend } from '../test/budgets.ts'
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
    expect(details[1]).toHaveTextContent(shown('650.0000'))
    expect(details[2]).toHaveTextContent('Open')
    expect(screen.getByRole('link', { name: 'Edit budget' })).toHaveAttribute('href', '/budgets/1/edit')
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
    const start = suggestedStart('MONTHLY', todayIso())
    expect(progressRequests(requests)[0].url.searchParams.toString()).toBe(
      `startDate=${start}&includeProjected=false`,
    )
    expect(screen.getByLabelText('Start date')).toHaveValue(start)

    const table = screen.getByRole('table', { name: 'Progress' })
    const food = within(table).getByRole('row', { name: /Food/ })
    expect(food).toHaveTextContent(shown('520.0000'))
    expect(food).toHaveTextContent(shown('-20.0000'))
    expect(food).toHaveTextContent('Over budget')
    const total = within(table).getByRole('row', { name: /Total/ })
    expect(total).toHaveTextContent(shown('560.0000'))
    expect(total).toHaveTextContent('Under budget')
  })

  it('checks another period, with planned transactions when asked, keeping the start date', async () => {
    const requests = mockBudgetBackend()
    const user = userEvent.setup()
    const router = await renderAt('/budgets/1?startDate=2026-12-15')

    await screen.findByRole('table', { name: 'Progress' })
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
