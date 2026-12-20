import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { applySavedTheme } from './theme.ts'
import { ThemeToggle } from './ThemeToggle.tsx'

afterEach(() => {
  delete document.documentElement.dataset.theme
  localStorage.clear()
})

describe('ThemeToggle', () => {
  it('starts dark and switches to light and back', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)

    await user.click(screen.getByRole('button', { name: 'Light theme' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')

    await user.click(screen.getByRole('button', { name: 'Dark theme' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('button', { name: 'Light theme' })).toBeInTheDocument()
  })

  it('keeps the choice for the next visit', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)
    await user.click(screen.getByRole('button', { name: 'Light theme' }))

    // A reload: the attribute is gone until main.tsx applies the saved theme.
    delete document.documentElement.dataset.theme
    applySavedTheme()

    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })

  it('uses the dark theme when nothing is saved', () => {
    applySavedTheme()
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })
})
