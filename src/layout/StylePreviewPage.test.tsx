import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../routes.tsx'
import { mockBaseCurrencySet } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'

async function renderPreview() {
  await logInAs()
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/'] })} />)
}

beforeEach(() => {
  // The pages need a base currency (requireBaseCurrency).
  mockBaseCurrencySet()
})

describe('StylePreviewPage', () => {
  it('shows the sample lists with amounts that carry their sign', async () => {
    await renderPreview()
    expect(await screen.findByRole('heading', { level: 1, name: 'mybudget' })).toBeInTheDocument()
    const transactions = screen.getAllByRole('table')[1]
    expect(within(transactions).getByText('−₡2,500.50')).toBeInTheDocument()
    expect(within(transactions).getByText('+₡850,000.00')).toBeInTheDocument()
    expect(screen.getByText('owed')).toBeInTheDocument()
  })

  it('opens and closes the confirmation dialog', async () => {
    const user = userEvent.setup()
    await renderPreview()
    const dialog = await screen.findByRole('dialog', { hidden: true })
    expect(dialog).not.toHaveAttribute('open')

    await user.click((await screen.findAllByRole('button', { name: 'Close the account' }))[0])
    expect(dialog).toHaveAttribute('open')

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(dialog).not.toHaveAttribute('open')
  })
})
