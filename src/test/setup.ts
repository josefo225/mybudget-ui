// Runs before every test file.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { userManager } from '../auth/userManager.ts'

// jsdom has <dialog> but not its methods: open and close it as a browser does (without the
// modal focus handling, which only a real browser does).
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = openDialog
  HTMLDialogElement.prototype.close = closeDialog
}

function openDialog(this: HTMLDialogElement) {
  this.setAttribute('open', '')
}

function closeDialog(this: HTMLDialogElement) {
  this.removeAttribute('open')
  this.dispatchEvent(new Event('close'))
}

// Vitest globals are off, so Testing Library can't register its automatic cleanup.
afterEach(async () => {
  cleanup()
  // Every test starts logged out (the user lives in memory, shared by the tests of a file).
  await userManager.removeUser()
  // Every test starts without a last date saved (new forms start on today).
  sessionStorage.clear()
  vi.restoreAllMocks()
})
