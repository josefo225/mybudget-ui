import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { baseCurrencySetting, jsonResponse, mockApiRequests, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { node, testTree } from '../test/categories.ts'

const created = node(8, 'Lamps', 4)

/** A fake backend: the base currency is set; `POST /categories` answers what `create` gives. */
function mockBackend(create: (request: ApiRequest) => unknown = () => jsonResponse(201, created)) {
  return mockApiRequests((request) => {
    const { pathname } = request.url
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/categories') && request.method === 'POST') return create(request)
    if (pathname.endsWith('/categories')) return testTree()
    if (pathname.endsWith('/categories/8')) return created
    return {}
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

describe('new category page', () => {
  it('creates a subcategory under the parent of the link, then opens its page', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/categories/new?parent=4')

    const parent = await screen.findByRole('combobox', { name: 'Parent category' })
    expect(parent).toHaveValue('4')
    expect(requests[requests.length - 1].url.searchParams.toString()).toBe('active=true')
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Lamps')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(await screen.findByText('Category Lamps created.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/categories/8')
    const post = requests.find((request) => request.method === 'POST')
    expect(post?.body).toEqual({ name: 'Lamps', description: '', parentId: 4 })
  })

  it('creates a top-level category, offering as parents only those that can take one', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/categories/new')

    const parent = await screen.findByRole('combobox', { name: 'Parent category' })
    expect(parent).toHaveValue('')
    expect(screen.getByRole('option', { name: 'Home › Furniture › Room' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Bed/ })).not.toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Travel')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    await vi.waitFor(() => expect(requests.some((request) => request.method === 'POST')).toBe(true))
    expect(requests.find((request) => request.method === 'POST')?.body).toMatchObject({ parentId: null })
  })

  it('says when the name is taken at that level', async () => {
    mockBackend(() =>
      jsonResponse(422, {
        status: 422,
        code: 'category.nameTaken',
        args: { name: 'Groceries' },
        requestId: 'req-422',
      }),
    )
    const user = userEvent.setup()
    await renderAt('/categories/new?parent=1')

    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Groceries')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(await screen.findByText(/already called "Groceries"/)).toBeInTheDocument()
    expect(screen.getByText(/req-422/)).toBeInTheDocument()
  })

  it('shows field errors next to their field', async () => {
    mockBackend(() =>
      jsonResponse(400, {
        status: 400,
        code: 'request.validation',
        requestId: 'req-400',
        errors: { name: { code: 'NotBlank', message: 'must not be blank' } },
      }),
    )
    const user = userEvent.setup()
    await renderAt('/categories/new')

    const name = await screen.findByRole('textbox', { name: 'Name' })
    await user.type(name, ' ')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    await vi.waitFor(() => expect(name).toHaveAccessibleDescription('Required.'))
    expect(name).toBeInvalid()
  })
})
