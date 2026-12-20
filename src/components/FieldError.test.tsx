import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FieldError } from './FieldError.tsx'

describe('FieldError', () => {
  it('shows the translated error, described by the input', () => {
    render(
      <>
        <label htmlFor="name">Name</label>
        <input id="name" name="name" aria-invalid aria-describedby="name-error" />
        <FieldError id="name-error" error={{ code: 'NotBlank', message: 'must not be blank', args: {} }} />
      </>,
    )

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAccessibleDescription('Required.')
  })

  it('shows nothing for a valid field', () => {
    const { container } = render(<FieldError id="name-error" error={undefined} />)

    expect(container).toBeEmptyDOMElement()
  })
})
