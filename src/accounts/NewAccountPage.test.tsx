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
import type { Account } from './types.ts'

const [, , USD] = currencies

const created: Account = {
  id: 7,
  name: 'Visa',
  currency: USD,
  accountType: 'CREDIT_CARD',
  bank: 'Bank B',
  active: true,
  version: 0,
  balance: '0.00',
}

/** A fake backend: the base currency is set; `POST /accounts` answers what `create` gives. */
function mockBackend(create: (request: ApiRequest) => unknown = () => jsonResponse(201, created)) {
  return mockApiRequests((request) => {
    const { pathname } = request.url
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/accounts') && request.method === 'POST') return create(request)
    if (pathname.endsWith('/accounts/7')) return created
    if (pathname.endsWith('/transactions'))
      return { content: [], page: { size: 1, number: 0, totalElements: 0, totalPages: 0 } }
    return {}
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Visa')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'CREDIT_CARD')
  await user.type(screen.getByRole('textbox', { name: 'Bank' }), 'Bank B')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Currency' }), 'USD')
}

describe('new account page', () => {
  it('creates the account and opens its page with a confirmation', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/accounts/new')

    expect(await screen.findByRole('heading', { level: 1, name: 'New account' })).toBeInTheDocument()
    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Visa' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/accounts/7')
    expect(screen.getByText('Account Visa created.')).toBeInTheDocument()
    const post = requests.find((request) => request.method === 'POST')
    expect(post?.body).toEqual({
      name: 'Visa',
      currencyCode: 'USD',
      accountType: 'CREDIT_CARD',
      bank: 'Bank B',
    })
  })

  it('offers every currency from the API, and says it cannot change', async () => {
    mockBackend()

    await renderAt('/accounts/new')

    const select = await screen.findByRole('combobox', { name: 'Currency' })
    expect(select).toHaveAccessibleDescription('The currency cannot be changed later.')
    expect(screen.getAllByRole('option', { name: /\((CRC|MXN|USD),/ })).toHaveLength(3)
  })

  it('shows field errors next to their field', async () => {
    mockBackend(() =>
      jsonResponse(400, {
        status: 400,
        code: 'request.validation',
        requestId: 'req-1',
        errors: {
          name: { code: 'Size', args: { min: 1, max: 120 }, message: 'size must be between 1 and 120' },
        },
      }),
    )
    const user = userEvent.setup()
    await renderAt('/accounts/new')

    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    const name = screen.getByRole('textbox', { name: 'Name' })
    await vi.waitFor(() => expect(name).toHaveAccessibleDescription('Must be 1 to 120 characters long.'))
    expect(name).toBeInvalid()
    expect(screen.getByText(/req-1/)).toBeInTheDocument()
  })

  it('shows the error of a currency the API does not know', async () => {
    mockBackend(() =>
      jsonResponse(422, {
        status: 422,
        code: 'currency.unknown',
        args: { currencyCode: 'USD' },
        requestId: 'req-2',
        detail: 'Unknown currency',
      }),
    )
    const user = userEvent.setup()
    await renderAt('/accounts/new')

    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('The currency USD is not available.')).toBeInTheDocument()
    expect(screen.getByText(/req-2/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'New account' })).toBeInTheDocument()
  })
})
