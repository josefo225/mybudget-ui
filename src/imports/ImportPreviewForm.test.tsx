import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, useLoaderData, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import type { Account } from '../accounts/types.ts'
import { placeAll } from '../categories/tree.ts'
import { routes } from '../routes.tsx'
import { jsonResponse, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { testTree } from '../test/categories.ts'
import { bank, mockImportBackend, rows, wallet } from '../test/imports.ts'
import { ImportPreviewForm } from './ImportPreviewForm.tsx'
import { importAction } from './importRoute.ts'

/*
 * The confirmation step with the real import action, on a page of its own: a preview can't be
 * reached through the page in these tests (Vitest can't send a jsdom file; see ImportPage.test).
 */

function PreviewHarness() {
  const { account } = useLoaderData<{ account: Account }>()
  return (
    <ImportPreviewForm
      account={account}
      rows={rows}
      categories={placeAll(testTree())}
      rateTo={account.currency.code === 'CRC' ? null : 'CRC'}
    />
  )
}

async function renderFor(account: Account) {
  await logInAs()
  const harness: RouteObject = {
    path: '/confirm/:id',
    loader: () => ({ account }),
    action: importAction,
    element: <PreviewHarness />,
  }
  const router = createMemoryRouter([harness, ...routes], { initialEntries: [`/confirm/${account.id}`] })
  render(<RouterProvider router={router} />)
  return router
}

const problem = (status: number, code: string) =>
  jsonResponse(status, { status, code, args: {}, requestId: `req-${status}` })
const sent = (requests: ApiRequest[]) => requests.filter(({ url }) => url.pathname.endsWith('/imports'))

describe('import confirmation', () => {
  it('shows each row as read, then saves the confirmed ones and says what was done', async () => {
    const requests = mockImportBackend()
    const user = userEvent.setup()
    const router = await renderFor(bank)

    const confirm = await screen.findByRole('region', { name: 'Confirm the rows' })
    const items = within(confirm).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Matches a recorded transaction')
    expect(within(items[0]).getByRole('combobox', { name: 'It is' })).toHaveValue('7')
    expect(within(items[0]).queryByRole('textbox', { name: 'Description' })).not.toBeInTheDocument()
    expect(items[1]).toHaveTextContent('New')
    expect(items[2]).toHaveTextContent('Already imported')
    expect(within(items[2]).getByRole('checkbox')).toBeDisabled()
    expect(within(items[2]).getByRole('checkbox')).not.toBeChecked()
    expect(within(confirm).queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()

    const description = within(items[1]).getByRole('textbox', { name: 'Description' })
    await user.clear(description)
    await user.type(description, 'Monthly salary')
    await user.type(within(items[1]).getByRole('combobox', { name: 'Category' }), 'Food')
    await user.click(within(confirm).getByRole('button', { name: 'Import 2 rows' }))

    expect(
      await screen.findByText('Import done: 1 created, 1 matched, 0 already imported.'),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/accounts/1/transactions')
    expect(sent(requests)[0].url.pathname).toMatch(/\/accounts\/1\/imports$/)
    expect(sent(requests)[0].body).toEqual({
      rows: [
        {
          date: '2026-12-02',
          description: 'DLC*UBER EATS SAN JOSE',
          type: 'OUTFLOW',
          amount: '15270.0800',
          exchangeRate: null,
          categoryId: null,
          bankReference: '120100000',
          bankDescription: 'DLC*UBER EATS SAN JOSE',
          transactionId: 7,
        },
        {
          date: '2026-12-15',
          description: 'Monthly salary',
          type: 'INFLOW',
          amount: '500000.0000',
          exchangeRate: null,
          categoryId: 1,
          bankReference: null,
          bankDescription: null,
          transactionId: null,
        },
      ],
    })
  })

  it('saves a category picked in one step, as picking a suggestion does', async () => {
    const requests = mockImportBackend()
    const user = userEvent.setup()
    await renderFor(bank)

    const confirm = await screen.findByRole('region', { name: 'Confirm the rows' })
    const category = within(within(confirm).getAllByRole('listitem')[1]).getByRole('combobox', {
      name: 'Category',
    })
    await user.tripleClick(category)
    await user.paste('Food › Groceries')
    await user.click(within(confirm).getByRole('button', { name: 'Import 2 rows' }))

    await vi.waitFor(() => expect(sent(requests)).toHaveLength(1))
    expect(sent(requests)[0].body).toMatchObject({ rows: [{ categoryId: null }, { categoryId: 2 }] })
  })

  it('leaves out the rows unchecked, and creates a matched row when told it is none', async () => {
    const requests = mockImportBackend()
    const user = userEvent.setup()
    await renderFor(bank)

    const confirm = await screen.findByRole('region', { name: 'Confirm the rows' })
    const items = within(confirm).getAllByRole('listitem')
    await user.click(within(items[1]).getByRole('checkbox'))
    await user.selectOptions(within(items[0]).getByRole('combobox', { name: 'It is' }), '')
    expect(within(items[0]).getByRole('textbox', { name: 'Description' })).toHaveValue(
      'DLC*UBER EATS SAN JOSE',
    )
    await user.click(within(confirm).getByRole('button', { name: 'Import 1 rows' }))

    await vi.waitFor(() => expect(sent(requests)).toHaveLength(1))
    expect(sent(requests)[0].body).toEqual({
      rows: [expect.objectContaining({ date: '2026-12-02', transactionId: null, categoryId: null })],
    })
  })

  it('asks for one rate for the file in another currency than the base one', async () => {
    const requests = mockImportBackend()
    const user = userEvent.setup()
    await renderFor(wallet)

    const confirm = await screen.findByRole('region', { name: 'Confirm the rows' })
    await user.type(within(confirm).getByRole('textbox', { name: 'Exchange rate (USD to CRC)' }), '510.25')
    await user.click(within(confirm).getByRole('button', { name: 'Import 2 rows' }))

    await vi.waitFor(() => expect(sent(requests)).toHaveLength(1))
    expect(sent(requests)[0].body).toMatchObject({ exchangeRate: '510.25' })
  })

  it('stays on the confirmation when saving is refused', async () => {
    mockImportBackend({ save: () => problem(422, 'import.matchInvalid') })
    const user = userEvent.setup()
    const router = await renderFor(bank)

    const confirm = await screen.findByRole('region', { name: 'Confirm the rows' })
    await user.click(within(confirm).getByRole('button', { name: 'Import 2 rows' }))

    expect(await screen.findByText(/Load the preview again/)).toBeInTheDocument()
    expect(screen.getByText('Error id: req-422')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Confirm the rows' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/confirm/1')
  })
})
