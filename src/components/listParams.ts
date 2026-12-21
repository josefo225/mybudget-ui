/**
 * A list's status filter from the URL: without `active`, open items only (`true`); `false`
 * closed only; `active=any` every status (sent to the API as no filter).
 */
export function activeFilter(params: URLSearchParams): 'true' | 'false' | 'any' {
  const active = params.get('active')
  return active === 'false' || active === 'any' ? active : 'true'
}

export type Sort = {
  property: string
  direction: 'asc' | 'desc'
}

/** The list's sort from the URL (`sort=email,desc`); without one, the API's default. */
export function currentSort(params: URLSearchParams, defaultProperty: string): Sort {
  const [property, direction] = (params.get('sort') ?? '').split(',')
  if (!property) {
    return { property: defaultProperty, direction: 'asc' }
  }
  return { property, direction: direction === 'desc' ? 'desc' : 'asc' }
}

/** A link to the same list with some parameters changed (null removes one). */
export function withParams(params: URLSearchParams, changes: Record<string, string | null>): string {
  const next = new URLSearchParams(params)
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) {
      next.delete(name)
    } else {
      next.set(name, value)
    }
  }
  return `?${next.toString()}`
}
