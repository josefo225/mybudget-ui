import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { baseCurrencySetting, jsonResponse, mockApiRequests, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'

const currencies = [
  { code: 'CRC', name: 'Costa Rican colón', symbol: '₡' },
  { code: 'MXN', name: 'Mexican peso', symbol: '$' },
  { code: 'USD', name: 'US dollar', symbol: '$' },
]

type Backend = {
  /** The stored settings; the base currency is added when it is saved. */
  settings?: unknown[]
  /** What `POST /configuration` answers (default: the saved setting). */
  saveAnswer?: Response
}

/** A fake backend for the configuration and currencies endpoints. */
function mockBackend({ settings = [], saveAnswer }: Backend = {}) {
  let stored = settings
  return mockApiRequests((request: ApiRequest) => {
    const path = request.url.pathname
    if (path.endsWith('/currencies')) return currencies
    if (path.endsWith('/configuration') && request.method === 'POST') {
      if (saveAnswer) return saveAnswer
      stored = [{ ...baseCurrencySetting, value: (request.body as { value: string }).value }]
      return jsonResponse(201, stored[0])
    }
    if (path.endsWith('/configuration')) return stored
    return {}
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const currentPath = (router: Awaited<ReturnType<typeof renderAt>>) =>
  router.state.location.pathname + router.state.location.search

describe('base currency (finish signup)', () => {
  it('sends a user without a base currency to the welcome page, without the navigation', async () => {
    mockBackend()

    const router = await renderAt('/accounts')

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome to mybudget' })).toBeInTheDocument()
    expect(currentPath(router)).toBe('/welcome')
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
  })

  it('offers every currency with its code and symbol, and says it cannot be changed', async () => {
    mockBackend()

    await renderAt('/welcome')

    const select = await screen.findByRole('combobox', { name: 'Base currency' })
    expect(select).toHaveAccessibleDescription(/cannot be changed later/)
    const options = screen.getAllByRole('option').map((option) => option.textContent)
    expect(options).toHaveLength(4)
    expect(options[1]).toMatch(/\(CRC, ₡\)$/)
    expect(options[2]).toMatch(/\(MXN, \$\)$/)
    expect(options[3]).toMatch(/\(USD, \$\)$/)
  })

  it('saves the chosen currency and opens the app', async () => {
    const requests = mockBackend()
    const router = await renderAt('/welcome')
    const user = userEvent.setup()

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Base currency' }), 'CRC')
    await user.click(screen.getByRole('button', { name: 'Save and start' }))

    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(currentPath(router)).toBe('/')
    const save = requests.find((request) => request.method === 'POST')
    expect(save?.url.pathname).toBe('/api/v1/configuration')
    expect(save?.body).toEqual({ name: 'baseCurrency', value: 'CRC' })
  })

  it('asks the backend only once per session once the base currency is set', async () => {
    const requests = mockBackend({ settings: [baseCurrencySetting] })
    const router = await renderAt('/accounts')
    await screen.findByRole('heading', { level: 1, name: 'Accounts' })

    await router.navigate('/categories')
    await screen.findByRole('heading', { level: 1, name: 'Categories' })

    expect(requests.filter((request) => request.url.pathname.endsWith('/configuration'))).toHaveLength(1)
  })

  it('goes home when the welcome page is opened with the base currency already set', async () => {
    mockBackend({ settings: [baseCurrencySetting] })

    const router = await renderAt('/welcome')

    await vi.waitFor(() => expect(currentPath(router)).toBe('/'))
  })

  it('goes home when the base currency was already set elsewhere', async () => {
    mockBackend({
      saveAnswer: jsonResponse(422, {
        code: 'configuration.alreadySet',
        args: { name: 'baseCurrency' },
        requestId: 'req-1',
      }),
    })
    const router = await renderAt('/welcome')
    const user = userEvent.setup()

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Base currency' }), 'USD')
    await user.click(screen.getByRole('button', { name: 'Save and start' }))

    await vi.waitFor(() => expect(currentPath(router)).toBe('/'))
  })

  it('shows a refused save in the form, with its error id and the field error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockBackend({
      saveAnswer: jsonResponse(400, {
        code: 'request.validation',
        requestId: 'req-400',
        errors: { value: { code: 'NotBlank', message: 'must not be blank' } },
      }),
    })
    await renderAt('/welcome')
    const user = userEvent.setup()

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Base currency' }), 'CRC')
    await user.click(screen.getByRole('button', { name: 'Save and start' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Error id: req-400')
    expect(screen.getByRole('combobox', { name: 'Base currency' })).toHaveAccessibleDescription('Required.')
    expect(screen.getByRole('combobox', { name: 'Base currency' })).toHaveAttribute('aria-invalid', 'true')
  })
})
