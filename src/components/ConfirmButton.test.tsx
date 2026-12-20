import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmButton } from './ConfirmButton.tsx'

function renderButton(onConfirm = vi.fn<() => void>(), disabled = false) {
  render(
    <ConfirmButton
      label="Close the account"
      title="Close Savings?"
      message="Its transactions become read-only until it is reopened."
      confirmLabel="Yes, close it"
      onConfirm={onConfirm}
      disabled={disabled}
    />,
  )
  return onConfirm
}

describe('ConfirmButton', () => {
  it('asks in a dialog before doing anything', async () => {
    const onConfirm = renderButton()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Close the account' }))

    const dialog = screen.getByRole('dialog', { name: 'Close Savings?' })
    expect(dialog).toHaveTextContent('Its transactions become read-only until it is reopened.')
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('does nothing when cancelled', async () => {
    const onConfirm = renderButton()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Close the account' }))

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('closes and calls onConfirm when confirmed', async () => {
    const onConfirm = renderButton()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Close the account' }))

    await user.click(screen.getByRole('button', { name: 'Yes, close it' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('can be disabled (e.g. while saving)', () => {
    renderButton(vi.fn<() => void>(), true)

    expect(screen.getByRole('button', { name: 'Close the account' })).toBeDisabled()
  })
})
