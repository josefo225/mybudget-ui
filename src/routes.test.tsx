import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { userManager } from './auth/userManager.ts'
import { routes } from './routes.tsx'
import { mockBaseCurrencySet } from './test/api.ts'
import { fakeUser, logInAs } from './test/auth.ts'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  // The pages need a base currency (requireBaseCurrency).
  mockBaseCurrencySet()
})

describe('routes: login and logout', () => {
  it('sends a visitor without a login to gatekeeper, coming back to the same page', async () => {
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()

    renderAt('/accounts?active=true')

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledWith({ state: '/accounts?active=true' }))
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it("shows the page with the user's name and a logout button to a logged-in user", async () => {
    await logInAs(fakeUser({ name: 'Ana Budget' }))

    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'mybudget' })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toHaveTextContent('Ana Budget')
    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
  })

  it('shows the not-found page inside the layout for an unknown address', async () => {
    await logInAs()

    renderAt('/no-such-page')

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/')
  })

  it('shows "no access" with a logout button to a user without the USER role, without a new login', async () => {
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    await logInAs(fakeUser({ roles: ['ADMIN'], email: 'bob@example.com' }))

    renderAt('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No access to mybudget' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/bob@example\.com does not have access to mybudget/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(signinRedirect).not.toHaveBeenCalled()
  })

  it('logs out through gatekeeper', async () => {
    const signoutRedirect = vi.spyOn(userManager, 'signoutRedirect').mockResolvedValue()
    await logInAs()
    renderAt('/')

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Log out' }))

    expect(signoutRedirect).toHaveBeenCalledOnce()
  })

  it('shows "logged out" when the token renewal fails, and logs in again from there', async () => {
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    await logInAs()
    renderAt('/no-such-page?x=1')
    await screen.findByRole('button', { name: 'Log out' })

    // The event oidc-client-ts raises when a renewal fails (faking a real one needs timers and the token endpoint).
    // oxlint-disable-next-line no-underscore-dangle
    await act(() => userManager.events._raiseSilentRenewError(new Error('invalid_grant')))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'You have been logged out' }),
    ).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Log in' }))
    expect(signinRedirect).toHaveBeenCalledWith({ state: '/no-such-page?x=1' })
  })

  it('completes the login on /callback and goes back to the page the user was on', async () => {
    const user = fakeUser({ state: '/no-such-page?x=1' })
    const callback = vi.spyOn(userManager, 'signinRedirectCallback').mockImplementation(async () => {
      await logInAs(user)
      return user
    })

    const router = renderAt('/callback?code=abc&state=xyz')

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(callback).toHaveBeenCalledWith(expect.stringContaining('/callback?code=abc&state=xyz'))
    expect(router.state.location.pathname + router.state.location.search).toBe('/no-such-page?x=1')
  })

  it('shows "login failed" with a way to try again when the callback fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(userManager, 'signinRedirectCallback').mockRejectedValue(new Error('invalid_grant'))

    renderAt('/callback?code=abc&state=xyz')

    expect(await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
    expect(screen.getByText('The login could not be completed. Try again.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/')
  })

  it('shows an error page instead of looping when gatekeeper cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(userManager, 'signinRedirect').mockRejectedValue(new TypeError('Failed to fetch'))

    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
  })
})
