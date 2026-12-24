import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { currencies, jsonResponse, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { suggestions } from '../test/categories.ts'
import { findLine, line, mockBudgetBackend, testBudget } from '../test/budgets.ts'
import type { BudgetCategory } from './types.ts'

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
    expect(line(1).getByRole('combobox', { name: 'Category' })).toHaveValue('Food')
    expect(line(1).getByRole('textbox', { name: 'Planned amount (CRC)' })).toHaveValue('500.0000')
    await user.click(line(2).getByRole('button', { name: 'Remove' }))
    expect(save).toBeEnabled()
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/budgets/1')
    expect(screen.getByRole('table', { name: 'Money out' })).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toEqual({
      name: 'Home',
      period: 'MONTHLY',
      categories: [{ categoryId: 1, type: 'OUTFLOW', currencyCode: 'CRC', amount: '500.0000' }],
      version: 0,
    })
  })

  it('leaves out, in each line, the categories another line already covers', async () => {
    mockBudgetBackend()
    await renderAt('/budgets/1/edit')

    const first = (await findLine(1)).getByRole('combobox', { name: 'Category' })
    expect(suggestions(first)).toEqual(['Food', 'Food › Groceries'])
    expect(suggestions(line(2).getByRole('combobox', { name: 'Category' }))).toEqual([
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

    const second = (await findLine(2)).getByRole('combobox', { name: 'Category' })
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

    const type = (await findLine(2)).getByRole('combobox', { name: 'Type' })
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

  it('loads a line in another currency with its rate, and plans another one in dollars', async () => {
    const usd = currencies[2]
    const gym: BudgetCategory = {
      category: { id: 2, name: 'Groceries' },
      fullName: 'Food > Groceries',
      type: 'OUTFLOW',
      currency: usd,
      amount: '40.0000',
      exchangeRate: '510.000000',
      baseAmount: '20400.0000',
    }
    const requests = mockBudgetBackend({ budget: testBudget({ categories: [gym] }) })
    const user = userEvent.setup()
    await renderAt('/budgets/1/edit')

    expect((await findLine(1)).getByRole('combobox', { name: 'Currency' })).toHaveValue('USD')
    expect(line(1).getByRole('textbox', { name: 'Planned amount (USD)' })).toHaveValue('40.0000')
    expect(line(1).getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })).toHaveValue('510.000000')
    expect(line(1).getByRole('textbox', { name: 'Planned amount in CRC' })).toHaveValue('20,400.0000')
    const save = screen.getByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Add category' }))
    await user.type(line(2).getByRole('combobox', { name: 'Category' }), 'Home')
    expect(line(2).queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    await user.selectOptions(line(2).getByRole('combobox', { name: 'Currency' }), 'USD')
    // The usual rate starts as the first dollar line's.
    const rate = line(2).getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })
    expect(rate).toHaveValue('510.000000')
    await user.type(line(2).getByRole('textbox', { name: 'Planned amount (USD)' }), '100')
    await user.clear(rate)
    await user.type(rate, '500')
    expect(line(2).getByRole('textbox', { name: 'Planned amount in CRC' })).toHaveValue('50,000.0000')
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toMatchObject({
      categories: [
        {
          categoryId: 2,
          type: 'OUTFLOW',
          currencyCode: 'USD',
          amount: '40.0000',
          exchangeRate: '510.000000',
        },
        { categoryId: 3, type: 'OUTFLOW', currencyCode: 'USD', amount: '100', exchangeRate: '500' },
      ],
    })
  })

  it('sets the usual rate on every line in its currency, leaving the others', async () => {
    const usd = currencies[2]
    const inUsd = (id: number, name: string, amount: string, exchangeRate: string): BudgetCategory => ({
      category: { id, name },
      fullName: name,
      type: 'OUTFLOW',
      currency: usd,
      amount,
      exchangeRate,
      baseAmount: '1.0000',
    })
    const requests = mockBudgetBackend({
      budget: testBudget({
        categories: [
          testBudget().categories[0],
          inUsd(3, 'Home', '100.0000', '505.000000'),
          inUsd(2, 'Groceries', '40.0000', '510.000000'),
        ],
      }),
    })
    const user = userEvent.setup()
    await renderAt('/budgets/1/edit')

    expect(await screen.findByRole('combobox', { name: 'Currency of the usual rate' })).toHaveValue('USD')
    const usual = screen.getByRole('textbox', { name: 'Usual exchange rate (USD to CRC)' })
    expect(usual).toHaveValue('505.000000')
    const save = screen.getByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()
    await user.clear(usual)
    await user.type(usual, '520')
    expect(save).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Apply to all USD lines' }))

    expect(line(2).getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })).toHaveValue('520')
    expect(line(2).getByRole('textbox', { name: 'Planned amount in CRC' })).toHaveValue('52,000.0000')
    expect(line(3).getByRole('textbox', { name: 'Exchange rate (USD to CRC)' })).toHaveValue('520')
    expect(line(3).getByRole('textbox', { name: 'Planned amount in CRC' })).toHaveValue('20,800.0000')
    expect(line(1).queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    expect(save).toBeEnabled()
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toMatchObject({
      categories: [
        { categoryId: 1, currencyCode: 'CRC', amount: '500.0000' },
        { categoryId: 3, currencyCode: 'USD', amount: '100.0000', exchangeRate: '520' },
        { categoryId: 2, currencyCode: 'USD', amount: '40.0000', exchangeRate: '520' },
      ],
    })
    expect(JSON.stringify(sent(requests, 'PUT')[0].body)).not.toContain('"exchangeRate":"1')
  })

  it('saves another category picked in one step, as picking a suggestion does', async () => {
    const requests = mockBudgetBackend()
    const user = userEvent.setup()
    await renderAt('/budgets/1/edit')

    const category = (await findLine(2)).getByRole('combobox', { name: 'Category' })
    await user.tripleClick(category)
    await user.paste('Home')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toMatchObject({
      categories: [{ categoryId: 1 }, { categoryId: 3 }],
    })
  })

  it('keeps a closed category that is still in the budget', async () => {
    mockBudgetBackend({
      budget: testBudget({
        categories: [
          {
            ...testBudget().categories[0],
            category: { id: 7, name: 'Old' },
            fullName: 'Old',
            amount: '10.0000',
          },
        ],
      }),
    })
    await renderAt('/budgets/1/edit')

    expect((await findLine(1)).getByRole('combobox', { name: 'Category' })).toHaveValue('Old (closed)')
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
