import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { categoryBody } from './categoryForm.ts'
import { parentChoices } from './tree.ts'
import type { Category, CategoryNode } from './types.ts'

/** The new category page: the open categories it can go under, and the parent the link chose. */
export async function newCategoryLoader({ request }: LoaderFunctionArgs) {
  const tree = await api.get<CategoryNode[]>('/categories', {
    query: { active: true },
    signal: request.signal,
  })
  const parents = parentChoices(tree)
  const asked = Number(new URL(request.url).searchParams.get('parent'))
  const parent = parents.find(({ node }) => node.id === asked) ?? null
  return { parents, parentId: parent?.node.id ?? null }
}

/** Creates the category, then opens its page; errors go back to the form. */
export async function newCategoryAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const result = await runAction(() => api.post<Category>('/categories', categoryBody(form)))
  // `?created`: the category's page says it was created.
  return result.status === 'saved' ? redirect(`/categories/${result.data.id}?created`) : result
}
