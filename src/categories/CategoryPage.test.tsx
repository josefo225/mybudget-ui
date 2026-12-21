import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { baseCurrencySetting, jsonResponse, mockApiRequests, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { testTree } from '../test/categories.ts'
import { findPlaced } from './tree.ts'
import type { Category, CategoryNode } from './types.ts'

type Change = (request: ApiRequest) => Response | undefined

/** A category as `GET /categories/{id}` answers it (without children). */
function single({ children: _children, ...category }: CategoryNode): Category {
  return category
}

/**
 * A fake backend over the test tree: `PUT` and `PATCH /active` change the category (version + 1)
 * unless `change` answers something else (a Response) for them.
 */
function mockBackend({ tree = testTree(), change }: { tree?: CategoryNode[]; change?: Change } = {}) {
  let current = tree
  const update = (id: number, fields: Partial<Category>) => {
    const visit = (nodes: CategoryNode[]): CategoryNode[] =>
      nodes.map((item) =>
        item.id === id
          ? { ...item, ...fields, version: item.version + 1 }
          : { ...item, children: visit(item.children) },
      )
    current = visit(current)
  }
  return mockApiRequests((request) => {
    const { pathname } = request.url
    const answer = request.method === 'GET' ? undefined : change?.(request)
    if (answer) return answer
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/categories')) return current
    const id = Number(/\/categories\/(\d+)/.exec(pathname)?.[1])
    if (request.method === 'PATCH') update(id, request.body as Partial<Category>)
    if (request.method === 'PUT') update(id, request.body as Partial<Category>)
    const placed = findPlaced(current, id)
    return placed
      ? single(placed.node)
      : jsonResponse(404, { status: 404, code: 'category.notFound', args: { id }, requestId: 'req-404' })
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const sent = (requests: ApiRequest[], method: string) =>
  requests.filter((request) => request.method === method)
const problem = (status: number, code: string, args: Record<string, unknown> = {}) =>
  jsonResponse(status, { status, code, args, requestId: `req-${status}` })

describe('category page', () => {
  it('shows where the category is, its details and its subcategories', async () => {
    mockBackend()

    await renderAt('/categories/4')

    expect(await screen.findByRole('heading', { level: 1, name: 'Furniture' })).toBeInTheDocument()
    const details = screen.getAllByRole('definition')
    expect(details[0]).toHaveTextContent('Home')
    expect(details[1]).toHaveTextContent('—')
    expect(details[2]).toHaveTextContent('Open')
    const children = screen.getByRole('region', { name: 'Subcategories' })
    expect(within(children).getByRole('link', { name: 'Room' })).toHaveAttribute('href', '/categories/5')
    expect(within(children).getByRole('link', { name: 'Add subcategory' })).toHaveAttribute(
      'href',
      '/categories/new?parent=4',
    )
  })

  it('offers no subcategory at the last level', async () => {
    mockBackend()

    await renderAt('/categories/6')

    const children = await screen.findByRole('region', { name: 'Subcategories' })
    expect(within(children).queryByRole('link', { name: 'Add subcategory' })).not.toBeInTheDocument()
    expect(within(children).getByText(/at the last level/)).toBeInTheDocument()
  })

  it('shows the error page for a category that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockBackend()

    await renderAt('/categories/99')

    expect(await screen.findByText('This category does not exist (id 99).')).toBeInTheDocument()
  })

  it('moves and renames the category with the loaded version, never under itself', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/categories/4')

    const save = await screen.findByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()
    const parent = screen.getByRole('combobox', { name: 'Parent category' })
    expect(parent).toHaveValue('3')
    expect(within(parent).queryByRole('option', { name: /Furniture/ })).not.toBeInTheDocument()
    await user.selectOptions(parent, '1')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Chairs and tables')
    await user.click(save)

    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(sent(requests, 'PUT')[0].body).toEqual({
      name: 'Furniture',
      description: 'Chairs and tables',
      parentId: 1,
      version: 0,
    })
    // The reloaded version starts the form again: nothing to save.
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())
  })

  it('shows what the API refuses when moving, and when the category changed elsewhere', async () => {
    let calls = 0
    mockBackend({
      change: () =>
        calls++ === 0 ? problem(422, 'category.maxDepth', { maxDepth: 4 }) : problem(409, 'conflict.version'),
    })
    const user = userEvent.setup()
    await renderAt('/categories/4')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Parent category' }), '2')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Categories can be at most 4 levels deep.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText(/changed elsewhere/)).toBeInTheDocument()
  })

  it('warns that closing closes the subcategories too', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    await renderAt('/categories/4')

    await user.click(await screen.findByRole('button', { name: 'Close the category' }))
    const dialog = screen.getByRole('dialog', { name: 'Close Furniture?' })
    expect(dialog).toHaveTextContent(/All its subcategories close too/)
    await user.click(within(dialog).getByRole('button', { name: 'Close the category' }))

    expect(await screen.findByText('Category closed.')).toBeInTheDocument()
    expect(sent(requests, 'PATCH')[0].body).toEqual({ active: false, version: 0 })
    expect(screen.getByRole('heading', { level: 1, name: 'Furniture (closed)' })).toBeInTheDocument()
  })

  it('closes a category without subcategories with a plain warning', async () => {
    mockBackend()
    const user = userEvent.setup()
    await renderAt('/categories/2')

    await user.click(await screen.findByRole('button', { name: 'Close the category' }))
    const dialog = screen.getByRole('dialog', { name: 'Close Groceries?' })
    expect(dialog).not.toHaveTextContent(/subcategories/)
  })

  it('says why a category cannot reopen under a closed parent', async () => {
    const tree = testTree()
    tree[2] = { ...tree[2], children: [{ ...tree[2], id: 9, name: 'Older', parentId: 7, children: [] }] }
    const requests = mockBackend({
      tree,
      change: () => problem(422, 'category.parentInactive', { parentId: 7 }),
    })
    const user = userEvent.setup()
    await renderAt('/categories/9')

    await user.click(await screen.findByRole('button', { name: 'Reopen the category' }))

    expect(await screen.findByText('The parent category is closed: reopen it first.')).toBeInTheDocument()
    expect(sent(requests, 'PATCH')[0].body).toEqual({ active: true, version: 0 })
  })
})
