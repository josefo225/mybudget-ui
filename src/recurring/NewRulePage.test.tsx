import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { todayIso } from '../money/format.ts'
import { routes } from '../routes.tsx'
import { jsonResponse } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { mockRecurringBackend } from '../test/recurring.ts'

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

describe('new recurring transaction page', () => {
  it('creates a rule that repeats until it is closed, then goes back to the list', async () => {
    const requests = mockRecurringBackend()
    const user = userEvent.setup()
    const router = await renderAt('/recurring/rules/new')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Account' }), '2')
    expect(screen.getByLabelText('First date')).toHaveValue(todayIso())
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Gym')
    await user.type(screen.getByRole('combobox', { name: 'Category' }), 'Home › Furniture')
    await user.type(screen.getByRole('textbox', { name: 'Amount (USD)' }), '1250.5')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Repeats' }), 'WEEKLY')
    await user.clear(screen.getByLabelText('First date'))
    await user.type(screen.getByLabelText('First date'), '2027-01-04')
    await user.click(screen.getByRole('button', { name: 'Create recurring transaction' }))

    expect(await screen.findByText('Recurring transaction created.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/recurring/rules')
    expect(requests.find(({ method }) => method === 'POST')?.body).toEqual({
      accountId: 2,
      description: 'Gym',
      type: 'OUTFLOW',
      amount: '1250.5',
      categoryId: 4,
      frequency: 'WEEKLY',
      startDate: '2027-01-04',
      endDate: null,
    })
  })

  it('says when the end date is before the start date', async () => {
    mockRecurringBackend({
      change: () =>
        jsonResponse(422, {
          status: 422,
          code: 'recurringTransaction.endBeforeStart',
          args: {},
          requestId: 'req-422',
        }),
    })
    const user = userEvent.setup()
    await renderAt('/recurring/rules/new')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Account' }), '1')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Gym')
    await user.type(screen.getByRole('textbox', { name: 'Amount (CRC)' }), '10')
    await user.type(screen.getByLabelText('Last date (optional)'), '2020-01-01')
    await user.click(screen.getByRole('button', { name: 'Create recurring transaction' }))

    expect(await screen.findByText('The end date cannot be before the start date.')).toBeInTheDocument()
    expect(screen.getByText('Error id: req-422')).toBeInTheDocument()
  })
})
