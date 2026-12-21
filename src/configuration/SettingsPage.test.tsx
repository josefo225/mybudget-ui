import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { currencyName } from '../currencies/currencyName.ts'
import { routes } from '../routes.tsx'
import {
  baseCurrencySetting,
  currencies,
  jsonResponse,
  mockApiRequests,
  type ApiRequest,
} from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { Setting } from './types.ts'

type Change = (request: ApiRequest) => Response | undefined

/**
 * A fake backend with the user's settings, stored as the page saves them (version + 1), unless
 * `change` answers something else (a Response) for a save.
 */
function mockBackend(start: Setting[], change?: Change) {
  let settings = start
  return mockApiRequests((request) => {
    const { pathname } = request.url
    const answer = request.method === 'GET' ? undefined : change?.(request)
    if (answer) return answer
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/configuration') && request.method === 'POST') {
      const body = request.body as Pick<Setting, 'name' | 'value' | 'description'>
      const created = { ...body, description: body.description || null, version: 0 }
      settings = [...settings, created]
      return jsonResponse(201, created)
    }
    if (pathname.endsWith('/configuration')) return settings
    const put = /\/configuration\/(\w+)$/.exec(pathname)
    if (put && request.method === 'PUT') {
      const body = request.body as Pick<Setting, 'value' | 'description'>
      settings = settings.map((setting) =>
        setting.name === put[1]
          ? { ...setting, ...body, description: body.description || null, version: setting.version + 1 }
          : setting,
      )
      return settings.find((setting) => setting.name === put[1])
    }
    return {}
  })
}

async function renderSettings() {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: ['/settings'] })
  render(<RouterProvider router={router} />)
  return router
}

const sent = (requests: ApiRequest[], method: string) =>
  requests.filter((request) => request.method === method)

const section = (name: string) => screen.getByRole('region', { name })

describe('settings page', () => {
  it('shows the base currency with its description, with nothing to change', async () => {
    mockBackend([{ ...baseCurrencySetting, description: 'Where I live' }])

    await renderSettings()

    const base = await screen.findByRole('region', { name: 'Base currency' })
    expect(within(base).getByText(`CRC · ${currencyName(currencies[0])}`)).toBeInTheDocument()
    expect(within(base).getByText('Where I live')).toBeInTheDocument()
    expect(within(base).getByText(/cannot be changed yet/)).toBeInTheDocument()
    expect(within(base).queryByRole('button')).not.toBeInTheDocument()
    expect(within(base).queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('creates a setting that is not set yet, starting from the default', async () => {
    const requests = mockBackend([baseCurrencySetting])
    const user = userEvent.setup()
    await renderSettings()

    const amounts = await screen.findByRole('region', { name: 'Amounts' })
    const decimals = within(amounts).getByRole('combobox', { name: 'Decimals in amounts' })
    expect(decimals).toHaveValue('4')
    expect(
      within(decimals)
        .getAllByRole('option')
        .map(({ textContent }) => textContent),
    ).toEqual(['0', '1', '2', '3', '4'])
    expect(within(amounts).getByText(/Not set: 4, the default/)).toBeInTheDocument()
    const save = within(amounts).getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()
    await user.selectOptions(decimals, '2')
    await user.type(within(amounts).getByRole('textbox', { name: 'Description' }), 'Like my bank')
    await user.click(save)

    expect(await within(section('Amounts')).findByText('Setting saved.')).toBeInTheDocument()
    expect(sent(requests, 'POST')[0].body).toEqual({
      name: 'amountDecimals',
      value: '2',
      description: 'Like my bank',
    })
    // Now stored: no "Not set", nothing to save.
    await vi.waitFor(() => expect(within(section('Amounts')).queryByText(/Not set/)).not.toBeInTheDocument())
    expect(within(section('Amounts')).getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('changes a stored setting with its version, and warns about small rates', async () => {
    const requests = mockBackend([
      baseCurrencySetting,
      { name: 'rateDecimals', value: '6', description: null, version: 3 },
    ])
    const user = userEvent.setup()
    await renderSettings()

    const rates = await screen.findByRole('region', { name: 'Exchange rates' })
    expect(within(rates).getByText(/a small rate looks like zero/)).toBeInTheDocument()
    expect(within(rates).queryByText(/Not set/)).not.toBeInTheDocument()
    const decimals = within(rates).getByRole('combobox', { name: 'Decimals in rates' })
    expect(within(decimals).getAllByRole('option')).toHaveLength(7)
    await user.selectOptions(decimals, '4')
    // Back to the saved value: nothing to save again.
    await user.selectOptions(decimals, '6')
    expect(within(rates).getByRole('button', { name: 'Save' })).toBeDisabled()
    await user.selectOptions(decimals, '4')
    await user.click(within(rates).getByRole('button', { name: 'Save' }))

    expect(await within(section('Exchange rates')).findByText('Setting saved.')).toBeInTheDocument()
    const [put] = sent(requests, 'PUT')
    expect(put.url.pathname).toMatch(/\/configuration\/rateDecimals$/)
    expect(put.body).toEqual({ value: '4', description: '', version: 3 })
    await vi.waitFor(() =>
      expect(
        within(section('Exchange rates')).getByRole('combobox', { name: 'Decimals in rates' }),
      ).toHaveValue('4'),
    )
  })

  it('shows what the API refuses, and when the setting was changed elsewhere', async () => {
    let attempts = 0
    mockBackend(
      [baseCurrencySetting, { name: 'amountDecimals', value: '4', description: null, version: 0 }],
      () =>
        attempts++ === 0
          ? jsonResponse(422, {
              status: 422,
              code: 'configuration.invalidValue',
              args: { name: 'amountDecimals', min: 0, max: 4 },
              requestId: 'req-422',
            })
          : jsonResponse(409, { status: 409, code: 'conflict.version', requestId: 'req-409' }),
    )
    const user = userEvent.setup()
    await renderSettings()

    const amounts = await screen.findByRole('region', { name: 'Amounts' })
    await user.selectOptions(within(amounts).getByRole('combobox', { name: 'Decimals in amounts' }), '1')
    await user.click(within(amounts).getByRole('button', { name: 'Save' }))
    expect(await within(section('Amounts')).findByText(/req-422/)).toBeInTheDocument()

    await user.click(within(section('Amounts')).getByRole('button', { name: 'Save' }))
    expect(await within(section('Amounts')).findByText(/changed elsewhere/)).toBeInTheDocument()
    expect(within(section('Amounts')).getByText(/req-409/)).toBeInTheDocument()
  })
})
