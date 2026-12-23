import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { todayIso } from '../money/format.ts'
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

const posts = (requests: ApiRequest[], end: string) =>
  requests.filter(({ method, url }) => method === 'POST' && url.pathname.endsWith(end))
const card = (name: string) => screen.getByRole('region', { name })

describe('due recurring transactions page', () => {
  it('lists the open rules due until today, asking for the rate only in another currency', async () => {
    const requests = mockRecurringBackend()

    await renderAt('/recurring')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Recurring transactions due' }),
    ).toBeInTheDocument()
    const list = requests.find(({ url }) => url.pathname.endsWith('/recurring-transactions'))
    expect(list?.url.searchParams.get('active')).toBe('true')
    expect(list?.url.searchParams.get('dueUntil')).toBe(todayIso())
    const rentCard = card('Rent')
    expect(rentCard).toHaveTextContent('Due 01/12/26')
    expect(rentCard).toHaveTextContent('Bank · Home · Monthly')
    expect(within(rentCard).queryByRole('textbox', { name: /Exchange rate/ })).not.toBeInTheDocument()
    expect(
      within(card('Streaming')).getByRole('textbox', { name: /Exchange rate \(USD to CRC\)/ }),
    ).toBeRequired()
    expect(screen.getByRole('link', { name: 'Manage recurring transactions' })).toHaveAttribute(
      'href',
      '/recurring/rules',
    )
  })

  it("saves a date with the rule's amount, once per action, then says so", async () => {
    const requests = mockRecurringBackend()
    const user = userEvent.setup()
    await renderAt('/recurring')

    const rentCard = await screen.findByRole('region', { name: 'Rent' })
    expect(within(rentCard).getByRole('textbox', { name: 'Amount (CRC)' })).not.toBeRequired()
    await user.click(within(rentCard).getByRole('button', { name: 'Save as planned' }))

    expect(await screen.findByText(/Rent of 01\/12\/26 saved as a planned transaction/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the transaction' })).toHaveAttribute(
      'href',
      '/transactions/50',
    )
    const [save] = posts(requests, '/recurring-transactions/3/transactions')
    expect(save.body).toEqual({ version: 1 })
    expect(save.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
    // No longer due: the card is gone, the message stays.
    await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Rent' })).not.toBeInTheDocument())
  })

  it('saves another amount for this time, with the rate in another currency', async () => {
    const requests = mockRecurringBackend()
    const user = userEvent.setup()
    await renderAt('/recurring')

    const streaming = await screen.findByRole('region', { name: 'Streaming' })
    await user.type(within(streaming).getByRole('textbox', { name: 'Amount (USD)' }), '17.5')
    await user.type(
      within(streaming).getByRole('textbox', { name: /Exchange rate \(USD to CRC\)/ }),
      '510.25',
    )
    await user.click(within(streaming).getByRole('button', { name: 'Save as planned' }))

    await vi.waitFor(() => expect(posts(requests, '/4/transactions')).toHaveLength(1))
    expect(posts(requests, '/4/transactions')[0].body).toEqual({
      amount: '17.5',
      exchangeRate: '510.25',
      version: 1,
    })
  })

  it('shows why a date could not be saved in its card, and retries with the same key', async () => {
    let refuse = true
    const requests = mockRecurringBackend({
      change: ({ url }) => {
        if (!refuse || !url.pathname.endsWith('/transactions')) return undefined
        refuse = false
        return jsonResponse(422, {
          status: 422,
          code: 'category.inactive',
          args: { categoryId: 3 },
          requestId: 'req-422',
        })
      },
    })
    const user = userEvent.setup()
    await renderAt('/recurring')

    const rentCard = await screen.findByRole('region', { name: 'Rent' })
    await user.click(within(rentCard).getByRole('button', { name: 'Save as planned' }))

    expect(await within(rentCard).findByText('The chosen category is closed.')).toBeInTheDocument()
    expect(
      within(rentCard).getByText(/Edit the rule to choose another category, or close it/),
    ).toBeInTheDocument()
    expect(within(card('Streaming')).queryByText('The chosen category is closed.')).not.toBeInTheDocument()
    await user.click(within(card('Rent')).getByRole('button', { name: 'Save as planned' }))

    await vi.waitFor(() => expect(posts(requests, '/3/transactions')).toHaveLength(2))
    const [first, retry] = posts(requests, '/3/transactions')
    expect(retry.headers.get('Idempotency-Key')).toBe(first.headers.get('Idempotency-Key'))
  })

  it('skips a date after asking', async () => {
    const requests = mockRecurringBackend()
    const user = userEvent.setup()
    await renderAt('/recurring')

    const rentCard = await screen.findByRole('region', { name: 'Rent' })
    await user.click(within(rentCard).getByRole('button', { name: 'Skip this date' }))
    const dialog = screen.getByRole('dialog', { name: 'Skip Rent of 01/12/26?' })
    await user.click(within(dialog).getByRole('button', { name: 'Skip this date' }))

    expect(await screen.findByText('Rent of 01/12/26 skipped.')).toBeInTheDocument()
    expect(posts(requests, '/3/skip')[0].body).toEqual({ version: 1 })
    expect(posts(requests, '/transactions')).toHaveLength(0)
  })

  it('looks ahead to the date chosen, and says when nothing is due', async () => {
    const requests = mockRecurringBackend()

    await renderAt('/recurring?until=2026-11-30')

    expect(await screen.findByText('Nothing is due until 30/11/26.')).toBeInTheDocument()
    expect(screen.getByLabelText('Due until')).toHaveValue('2026-11-30')
    expect(
      requests
        .find(({ url }) => url.pathname.endsWith('/recurring-transactions'))
        ?.url.searchParams.get('dueUntil'),
    ).toBe('2026-11-30')
  })
})
