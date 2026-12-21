import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { activeFilter } from '../components/listParams.ts'
import type { CategoryNode } from './types.ts'

/**
 * The categories page: the tree (not paged) with the URL's filters. By default open categories
 * only; each match comes with its ancestors, so it keeps its path.
 */
export async function categoriesLoader({ request }: LoaderFunctionArgs) {
  const search = new URL(request.url).searchParams
  const active = activeFilter(search)
  const tree = await api.get<CategoryNode[]>('/categories', {
    query: { active: active === 'any' ? null : active, name: search.get('name') },
    signal: request.signal,
  })
  return { tree }
}
