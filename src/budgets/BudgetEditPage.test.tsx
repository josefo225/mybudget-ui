import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { jsonResponse, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { mockBudgetBackend, suggestions, testBudget } from '../test/budgets.ts'

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const sent = (requests: ApiRequest[], method: string) =>
  requests.filter((request) => request.method === method)

describe('edit budget page', () => {
  it('saves the lines with the loaded version, then shows the budget: removing one is a change', async () => {
    const requests = mockBudgetBackend()
    const user = userEvent.setup()
    const router = await renderAt('/budgets/1/edit')

    expect(await screen.findByRole('heading', { level: 1, name: 'Edit Home' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/budgets/1')
    const save = screen.getByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Category 1' })).toHaveValue('Food')
    expect(screen.getByRole('textbox', { name: 'Planned amount 1 (CRC)' })).toHaveValue('500.0000')
    await user.click(screen.getByRole('button', { name: 'Remove category 2' }))
    expect(save).toBeEnabled()
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/budgets/1')
    expect(screen.getByRole('table', { name: 'Money out' })).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toEqual({
      name: 'Home',
      period: 'MONTHLY',
      categories: [{ categoryId: 1, type: 'OUTFLOW', amount: '500.0000' }],
      version: 0,
    })
  })

  it('leaves out, in each line, the categories another line already covers', async () => {
    mockBudgetBackend()
    await renderAt('/budgets/1/edit')

    const first = await screen.findByRole('combobox', { name: 'Category 1' })
    expect(suggestions(first)).toEqual(['Food', 'Food › Groceries'])
    expect(suggestions(screen.getByRole('combobox', { name: 'Category 2' }))).toEqual([
      'Home',
      'Home › Furniture',
      'Home › Furniture › Room',
      'Home › Furniture › Room › Bed',
    ])
  })

  it('changes a line to another category found by typing', async () => {
    const requests = mockBudgetBackend()
    const user = userEvent.setup()
    await renderAt('/budgets/1/edit')

    const second = await screen.findByRole('combobox', { name: 'Category 2' })
    await user.clear(second)
    await user.type(second, 'Home')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toMatchObject({
      categories: [
        { categoryId: 1, type: 'OUTFLOW', amount: '500.0000' },
        { categoryId: 3, type: 'OUTFLOW', amount: '150.0000' },
      ],
    })
  })

  it('changes a line to money in', async () => {
    const requests = mockBudgetBackend()
    const user = userEvent.setup()
    await renderAt('/budgets/1/edit')

    const type = await screen.findByRole('combobox', { name: 'Type 2' })
    expect(type).toHaveValue('OUTFLOW')
    const save = screen.getByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()
    await user.selectOptions(type, 'Money in')
    expect(save).toBeEnabled()
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toMatchObject({
      categories: [
        { categoryId: 1, type: 'OUTFLOW', amount: '500.0000' },
        { categoryId: 4, type: 'INFLOW', amount: '150.0000' },
      ],
    })
  })

  it('keeps a closed category that is still in the budget', async () => {
    mockBudgetBackend({
      budget: testBudget({
        categories: [{ category: { id: 7, name: 'Old' }, type: 'OUTFLOW', amount: '10.0000' }],
      }),
    })
    await renderAt('/budgets/1/edit')

    expect(await screen.findByRole('combobox', { name: 'Category 1' })).toHaveValue('Old (closed)')
  })

  it('says when the budget changed elsewhere, staying on the page', async () => {
    mockBudgetBackend({
      change: () =>
        jsonResponse(409, { status: 409, code: 'conflict.version', args: {}, requestId: 'req-409' }),
    })
    const user = userEvent.setup()
    const router = await renderAt('/budgets/1/edit')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), ' 2')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText(/This was changed elsewhere/)).toBeInTheDocument()
    expect(screen.getByText('Error id: req-409')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/budgets/1/edit')
  })

  it('closes the budget after asking', async () => {
    const requests = mockBudgetBackend()
    const user = userEvent.setup()
    await renderAt('/budgets/1/edit')

    await user.click(await screen.findByRole('button', { name: 'Close the budget' }))
    const dialog = screen.getByRole('dialog', { name: 'Close Home?' })
    await user.click(within(dialog).getByRole('button', { name: 'Close the budget' }))

    expect(await screen.findByText('Budget closed.')).toBeInTheDocument()
    expect(sent(requests, 'PATCH')[0].body).toEqual({ active: false, version: 0 })
    await vi.waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Edit Home (closed)' })).toBeInTheDocument(),
    )
    expect(screen.getByRole('button', { name: 'Reopen the budget' })).toBeInTheDocument()
  })
})
