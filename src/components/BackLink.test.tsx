import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, useLocation } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { BackLink } from './BackLink.tsx'
import { backState, backToFrom } from './backTo.ts'

function ListPage() {
  const location = useLocation()
  return (
    <Link to="/accounts/1" state={backState(location)}>
      Savings
    </Link>
  )
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/accounts', element: <ListPage /> },
      { path: '/accounts/1', element: <BackLink to="/accounts" label="Back to accounts" /> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
}

describe('BackLink', () => {
  it('goes back to the list as it was (filters, sorting, page)', async () => {
    renderAt('/accounts?name=sav&page=2')

    await userEvent.setup().click(await screen.findByRole('link', { name: 'Savings' }))

    expect(await screen.findByRole('link', { name: 'Back to accounts' })).toHaveAttribute(
      'href',
      '/accounts?name=sav&page=2',
    )
  })

  it("goes to the list's plain address when the page was opened directly", async () => {
    renderAt('/accounts/1')

    expect(await screen.findByRole('link', { name: 'Back to accounts' })).toHaveAttribute('href', '/accounts')
  })
})

describe('backToFrom', () => {
  it.each([
    ['another site', { backTo: 'https://evil.example.com/' }],
    ['a protocol-relative URL', { backTo: '//evil.example.com/' }],
    ['no state', null],
    ['a non-string', { backTo: 3 }],
  ])('ignores %s', (_, state) => {
    expect(backToFrom(state)).toBeNull()
  })
})
