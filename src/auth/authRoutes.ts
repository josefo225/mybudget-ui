import { redirect, type LoaderFunctionArgs, type MiddlewareFunction } from 'react-router'
import { login, userManager } from './userManager.ts'

/**
 * Middleware for every page but /callback: without a logged-in user, sends the browser to
 * gatekeeper's login, which brings the user back to the same page.
 */
export const requireLogin: MiddlewareFunction = async ({ request }) => {
  const user = await userManager.getUser()
  if (user && !user.expired) {
    return
  }
  const url = new URL(request.url)
  await login(url.pathname + url.search)
  // The browser is leaving for gatekeeper: never let the page render meanwhile.
  return new Promise<never>(() => {})
}

/** /callback: completes the login and goes back to the page the user was on. */
export async function callbackLoader({ request }: LoaderFunctionArgs) {
  const user = await userManager.signinRedirectCallback(request.url)
  return redirect(safeReturnPath(user.state))
}

/** Only a path inside this app: the state must never send the user to another site. */
export function safeReturnPath(state: unknown): string {
  if (
    typeof state === 'string' &&
    state.startsWith('/') &&
    !state.startsWith('//') &&
    !state.startsWith('/\\') &&
    !state.startsWith('/callback')
  ) {
    return state
  }
  return '/'
}
