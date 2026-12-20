import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/ApiError.ts'
import { ErrorMessage } from './ErrorMessage.tsx'

describe('ErrorMessage', () => {
  it('announces the translated message with the error id', () => {
    const error = new ApiError({ status: 409, code: 'conflict.version', requestId: 'req-123' })

    render(<ErrorMessage error={error} />)

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent(
      'This was changed elsewhere. The page now shows the latest data: try again.',
    )
    expect(alert).toHaveTextContent('Error id: req-123')
  })
})
