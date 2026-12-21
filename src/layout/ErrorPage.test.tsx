import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/ApiError.ts'
import { ErrorPage } from './ErrorPage.tsx'

function renderFailingLoader(error: unknown) {
  const router = createMemoryRouter([
    {
      path: '/',
      loader: () => {
        throw error
      },
      element: <p>never shown</p>,
      errorElement: <ErrorPage text="A text for other errors." />,
    },
  ])
  render(<RouterProvider router={router} />)
}

describe('ErrorPage', () => {
  it("translates an API error a loader threw, with the error id, instead of the route's text", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    renderFailingLoader(
      new ApiError({
        status: 404,
        code: 'account.notFound',
        args: { id: 404 },
        requestId: 'req-9',
        detail: 'English',
      }),
    )

    expect(await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('This account does not exist (id 404).')
    expect(screen.getByRole('alert')).toHaveTextContent('Error id: req-9')
    expect(screen.queryByText('A text for other errors.')).not.toBeInTheDocument()
  })

  it("shows the route's text for any other error", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    renderFailingLoader(new Error('bug'))

    expect(await screen.findByText('A text for other errors.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/')
  })
})

describe('ErrorPage: signup not finished', () => {
  it('sends the user to choose the base currency instead of showing an error', async () => {
    const router = createMemoryRouter([
      {
        path: '/',
        loader: () => {
          throw new ApiError({ status: 422, code: 'configuration.baseCurrencyMissing', requestId: 'req-1' })
        },
        element: <p>never shown</p>,
        errorElement: <ErrorPage />,
      },
      { path: '/welcome', element: <h1>Welcome</h1> },
    ])
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome' })).toBeInTheDocument()
  })
})
