import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { jsonResponse, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { mockRecurringBackend } from '../test/recurring.ts'

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const sent = (requests: ApiRequest[], method: string) =>
  requests.filter((request) => request.method === method)

describe('edit recurring transaction page', () => {
  it('saves the changed rule with the loaded version, then goes back to the list', async () => {
    const requests = mockRecurringBackend()
    const user = userEvent.setup()
    const router = await renderAt('/recurring/rules/3')

    expect(await screen.findByRole('heading', { level: 1, name: 'Edit Rent' })).toBeInTheDocument()
    const details = screen.getAllByRole('definition')
    expect(details[0]).toHaveTextContent('Bank (CRC)')
    expect(details[1]).toHaveTextContent('01/12/26')
    expect(screen.queryByRole('combobox', { name: 'Account' })).not.toBeInTheDocument()
    expect(screen.getByText(/Changing it restarts the rule/)).toBeInTheDocument()
    const save = screen.getByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveValue('Home')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Repeats' }), 'YEARLY')
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/recurring/rules')
    expect(sent(requests, 'PUT')[0].body).toEqual({
      description: 'Rent',
      type: 'OUTFLOW',
      amount: '250000.0000',
      categoryId: 3,
      frequency: 'YEARLY',
      startDate: '2026-01-01',
      endDate: null,
      version: 1,
    })
  })

  it('saves another category picked in one step, as picking a suggestion does', async () => {
    const requests = mockRecurringBackend()
    const user = userEvent.setup()
    await renderAt('/recurring/rules/3')

    const category = await screen.findByRole('combobox', { name: 'Category' })
    await user.tripleClick(category)
    await user.paste('Food › Groceries')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toMatchObject({ categoryId: 2 })
  })

  it('says when the rule changed elsewhere, staying on the page', async () => {
    mockRecurringBackend({
      change: () =>
        jsonResponse(409, { status: 409, code: 'conflict.version', args: {}, requestId: 'req-409' }),
    })
    const user = userEvent.setup()
    const router = await renderAt('/recurring/rules/3')

    await user.type(await screen.findByRole('textbox', { name: 'Description' }), ' 2')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText(/This was changed elsewhere/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/recurring/rules/3')
  })

  it('closes the rule after asking', async () => {
    const requests = mockRecurringBackend()
    const user = userEvent.setup()
    await renderAt('/recurring/rules/3')

    await user.click(await screen.findByRole('button', { name: 'Close the rule' }))
    const dialog = screen.getByRole('dialog', { name: 'Close Rent?' })
    await user.click(within(dialog).getByRole('button', { name: 'Close the rule' }))

    expect(await screen.findByText('Rule closed.')).toBeInTheDocument()
    expect(sent(requests, 'PATCH')[0].body).toEqual({ active: false, version: 1 })
    await vi.waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Edit Rent (closed)' })).toBeInTheDocument(),
    )
  })

  it('shows the error page for a rule that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockRecurringBackend()

    await renderAt('/recurring/rules/99')

    expect(await screen.findByText('This recurring transaction does not exist (id 99).')).toBeInTheDocument()
  })
})
