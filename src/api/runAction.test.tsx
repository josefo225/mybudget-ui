import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Form, useActionData, useLoaderData } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { ApiError } from './ApiError.ts'
import { runAction, type ActionResult } from './runAction.ts'

const apiError = (status: number, code: string) => new ApiError({ status, code, requestId: 'req-1' })

describe('runAction', () => {
  it('returns the saved data', async () => {
    await expect(runAction(async () => ({ id: 1 }))).resolves.toEqual({
      status: 'saved',
      data: { id: 1 },
    })
  })

  it.each([
    [400, 'request.validation'],
    [409, 'conflict.version'],
    [422, 'category.nameTaken'],
    [0, 'network.unavailable'],
  ])('returns a %i error for the form to show', async (status, code) => {
    const error = apiError(status, code)

    await expect(
      runAction(() => {
        throw error
      }),
    ).resolves.toEqual({ status: 'error', error })
  })

  it.each([
    [404, 'account.notFound'],
    [500, 'server.error'],
  ])('throws a %i error to the route error page', async (status, code) => {
    const error = apiError(status, code)

    await expect(
      runAction(() => {
        throw error
      }),
    ).rejects.toBe(error)
  })

  it('throws anything that is not an API error', async () => {
    await expect(
      runAction(() => {
        throw new Error('bug')
      }),
    ).rejects.toThrow('bug')
  })

  it('in a route: shows a 409 in the form and the router reloads the data', async () => {
    let version = 0
    const router = createMemoryRouter([
      {
        path: '/',
        loader: () => ({ version }),
        action: () =>
          runAction(() => {
            version = 1 // someone else saved meanwhile
            throw apiError(409, 'conflict.version')
          }),
        element: <SavePage />,
      },
    ])
    render(<RouterProvider router={router} />)
    expect(await screen.findByText('Version 0')).toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This was changed elsewhere')
    expect(await screen.findByText('Version 1')).toBeInTheDocument()
  })
})

/** A page following the pattern: data from its loader, the action's error shown in the form. */
function SavePage() {
  const data = useLoaderData<{ version: number }>()
  const result = useActionData<ActionResult<unknown>>()
  return (
    <main>
      <p>Version {data.version}</p>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      <Form method="post">
        <button type="submit">Save</button>
      </Form>
    </main>
  )
}
