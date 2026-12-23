import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../routes.tsx'
import { logInAs } from '../test/auth.ts'
import { mockImportBackend } from '../test/imports.ts'

/*
 * Choosing the file. Previewing it can't be tested through the page: Vitest (5.1) can't read a
 * jsdom (31) file into the router's request. The preview step is tested on the action
 * (importRoute.test) and the confirmation on its own (ImportPreviewForm.test).
 */

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

describe('import page', () => {
  it('previews only once a file is chosen, with the template for other banks', async () => {
    mockImportBackend()
    const user = userEvent.setup()
    await renderAt('/accounts/1/import')

    expect(await screen.findByRole('heading', { level: 1, name: /Import a bank file/ })).toHaveTextContent(
      'Bank · CRC',
    )
    expect(screen.getByRole('combobox', { name: 'Format' })).toHaveValue('BAC')
    expect(screen.getByRole('link', { name: 'Download the CSV template' })).toHaveAttribute(
      'href',
      '/import-template.csv',
    )
    const previewButton = screen.getByRole('button', { name: 'Preview' })
    expect(previewButton).toBeDisabled()
    await user.upload(screen.getByLabelText('File'), new File(['x'], 'bank.csv', { type: 'text/csv' }))
    expect(previewButton).toBeEnabled()
  })

  it('refuses a file larger than the backend reads', async () => {
    mockImportBackend()
    const user = userEvent.setup()
    await renderAt('/accounts/1/import')

    const big = new File([new Uint8Array(1024 * 1024 + 1)], 'big.csv', { type: 'text/csv' })
    await user.upload(await screen.findByLabelText('File'), big)

    expect(screen.getByText(/larger than 1 MB/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Preview' })).toBeDisabled()
  })

  it('is linked from the account page', async () => {
    mockImportBackend()
    await renderAt('/accounts/1')

    expect(await screen.findByRole('link', { name: 'Import a file' })).toHaveAttribute(
      'href',
      '/accounts/1/import',
    )
  })
})
