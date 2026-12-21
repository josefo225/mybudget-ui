import type { Location } from 'react-router'

/** What a list puts in its links' `state`: its own address, for the next page's BackLink. */
export type BackState = { backTo: string }

/** The `state` for a link from a list: the list's address as it is now (filters, sort, page). */
export function backState(location: Location): BackState {
  return { backTo: location.pathname + location.search }
}

/**
 * The address to return to after an action (a list, with its filters), with a message for it:
 * "/transactions?status=PENDING" and "created" give "/transactions?status=PENDING&created".
 * Only a path inside this app (see backToFrom); anything else gives `fallback`.
 */
export function returnWith(backTo: string, message: string, fallback: string): string {
  const path = backToFrom({ backTo }) ?? fallback
  const [pathname, search = ''] = path.split('?')
  const params = new URLSearchParams(search)
  params.delete(message)
  const rest = params.toString()
  return `${pathname}?${rest ? `${rest}&` : ''}${message}`
}

/** The address a page was opened from, if a list passed one (and it is a path in this app). */
export function backToFrom(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'backTo' in state) {
    const { backTo } = state
    if (typeof backTo === 'string' && backTo.startsWith('/') && !backTo.startsWith('//')) {
      return backTo
    }
  }
  return null
}
