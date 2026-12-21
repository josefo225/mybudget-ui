import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { baseCurrencySetting, mockApiRequests } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { testTree } from '../test/categories.ts'
import type { CategoryNode } from './types.ts'

/** A fake backend: the base currency is set; `GET /categories` answers what `tree` gives for the URL. */
function mockBackend(tree: (url: URL) => CategoryNode[] = () => testTree()) {
  return mockApiRequests(({ url }) => {
    if (url.pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (url.pathname.endsWith('/categories')) return tree(url)
    return {}
  })
}

async function renderAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

/** The list item a category's link is in (with its badge, description and subcategories). */
function itemOf(link: HTMLElement): HTMLElement {
  const item = link.closest('li')
  if (!item) throw new Error('The link is not in a list item')
  return item
}

const lastTreeQuery = (requests: ReturnType<typeof mockBackend>) =>
  requests
    .filter(({ url }) => url.pathname.endsWith('/categories'))
    .at(-1)
    ?.url.searchParams.toString()

describe('categories page', () => {
  it('draws the tree nested, with links to each category, asking for open ones by default', async () => {
    const requests = mockBackend()

    await renderAt('/categories')

    const tree = await screen.findByRole('list', { name: 'Categories' })
    expect(lastTreeQuery(requests)).toBe('active=true')
    const food = itemOf(within(tree).getByRole('link', { name: 'Food' }))
    expect(within(food).getByRole('link', { name: 'Groceries' })).toHaveAttribute('href', '/categories/2')
    expect(within(food).getByText('Weekly shopping')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New category' })).toHaveAttribute('href', '/categories/new')
  })

  it('offers a subcategory only under open categories above the last level', async () => {
    mockBackend()

    await renderAt('/categories?active=any')

    expect(await screen.findByRole('link', { name: 'Add subcategory to Room' })).toHaveAttribute(
      'href',
      '/categories/new?parent=5',
    )
    expect(screen.queryByRole('link', { name: 'Add subcategory to Bed' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Add subcategory to Old' })).not.toBeInTheDocument()
    const old = itemOf(screen.getByRole('link', { name: 'Old' }))
    expect(within(old).getByText('Closed')).toBeInTheDocument()
  })

  it('searches by name and status, keeping them in the URL', async () => {
    const requests = mockBackend()
    const user = userEvent.setup()
    const router = await renderAt('/categories')

    const status = await screen.findByRole('combobox', { name: 'Status' })
    await user.type(screen.getByRole('searchbox', { name: 'Name' }), 'room')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await vi.waitFor(() => expect(lastTreeQuery(requests)).toBe('active=true&name=room'))
    // The new URL redraws the filters: change the status on the new form.
    await vi.waitFor(() => expect(screen.getByRole('combobox', { name: 'Status' })).not.toBe(status))

    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'any')
    await vi.waitFor(() => expect(lastTreeQuery(requests)).toBe('name=room'))
    expect(router.state.location.search).toBe('?name=room&active=any')
  })

  it('says when there are no categories yet', async () => {
    mockBackend(() => [])

    await renderAt('/categories')
    expect(await screen.findByText('You have no categories yet.')).toBeInTheDocument()
  })

  it('says when no category matches the filters', async () => {
    mockBackend(() => [])

    await renderAt('/categories?name=zzz')
    expect(await screen.findByText('No categories match these filters.')).toBeInTheDocument()
  })
})
