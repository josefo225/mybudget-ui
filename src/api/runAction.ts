import { ApiError } from './ApiError.ts'

/** What an action returns to its form: the saved data, or an error the user can fix. */
export type ActionResult<T> = { status: 'saved'; data: T } | { status: 'error'; error: ApiError }

/**
 * Errors the user can act on, shown in the form: validation (400), changed elsewhere (409),
 * refused by a rule (422) and the backend unreachable (0, try again). Everything else goes to
 * the route's error page.
 */
const SHOWN_IN_FORM = new Set([0, 400, 409, 422])

/**
 * Runs an action's API call. Every action uses it, so forms get one result shape. After a 409
 * the router reloads the page's data on its own (an action that returns revalidates).
 */
export async function runAction<T>(call: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'saved', data: await call() }
  } catch (error) {
    if (error instanceof ApiError && SHOWN_IN_FORM.has(error.status)) {
      return { status: 'error', error }
    }
    throw error
  }
}
