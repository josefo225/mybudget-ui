import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { categoryBody } from './categoryForm.ts'
import { findPlaced, parentChoices } from './tree.ts'
import type { Category, CategoryNode } from './types.ts'

/**
 * The category page: the category, and the whole tree (every status) for its path, its
 * subcategories and the parents it can move under.
 */
export async function categoryLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const id = params.id ?? ''
  const [category, tree] = await Promise.all([
    api.get<Category>(`/categories/${encodeURIComponent(id)}`, { signal }),
    api.get<CategoryNode[]>('/categories', { signal }),
  ])
  const placed = findPlaced(tree, category.id)
  return {
    category,
    ancestors: placed?.path.slice(0, -1) ?? [],
    level: placed?.level ?? 1,
    children: placed?.node.children ?? [],
    parents: parentChoices(tree, { moving: category.id, keep: category.parentId }),
  }
}

/**
 * The category page's changes, picked by the form's `intent`: edit (and move), close / reopen.
 * Updates send back the version the page loaded.
 */
export async function categoryAction({ params, request }: ActionFunctionArgs) {
  const path = `/categories/${encodeURIComponent(params.id ?? '')}`
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')

  switch (text('intent')) {
    case 'edit':
      return runAction(() =>
        api.put<Category>(path, { ...categoryBody(form), version: Number(text('version')) }),
      )
    case 'setActive':
      return runAction(() =>
        api.patch<Category>(`${path}/active`, {
          active: text('active') === 'true',
          version: Number(text('version')),
        }),
      )
    default:
      throw new Error(`Unknown intent ${text('intent')}`)
  }
}
