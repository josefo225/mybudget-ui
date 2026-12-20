import { expect, test } from '@playwright/test'

// A local account with the USER role in mybudget, from the environment only: never written in a
// file or logged.
const email = process.env.E2E_USER_EMAIL ?? ''
const password = process.env.E2E_USER_PASSWORD ?? ''

const gatekeeperLogin = 'http://localhost:8081/login'
const appHome = 'http://localhost:5173/'

test('a user logs in through gatekeeper, stays logged in after a reload and logs out', async ({ page }) => {
  expect(email && password, 'Set E2E_USER_EMAIL and E2E_USER_PASSWORD (a local mybudget user)').toBeTruthy()

  // Login: the app sends the browser to gatekeeper's own login page.
  await page.goto('/')
  await expect(page).toHaveURL(gatekeeperLogin)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()

  await expect(page).toHaveURL(appHome)
  const logout = page.getByRole('banner').getByRole('button', { name: 'Log out' })
  await expect(logout).toBeVisible()

  // Reload: tokens are only in memory, gatekeeper's session brings the user back without the password.
  const visited: string[] = []
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) visited.push(frame.url())
  })
  await page.reload()
  await expect(logout).toBeVisible()
  await expect(page).toHaveURL(appHome)
  expect(visited.some((url) => url.startsWith(gatekeeperLogin))).toBe(false)

  // Logout: the refresh token is revoked first, then gatekeeper's session ends, so coming back
  // to the app asks for the login again.
  const revoke = page.waitForRequest((request) => request.url().endsWith('/oauth2/revoke'))
  await logout.click()
  await revoke
  await expect(page).toHaveURL(gatekeeperLogin)
})
