import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/ApiError.ts'
import { hasErrorMessage, hasFieldMessage, translateError, translateFieldError } from './errors.ts'

// Every code in docs/mybudget-api.md's tables (Error codes and translation): keep them in sync.
const errorCodes = [
  'request.validation',
  'request.invalidSort',
  'request.invalid',
  'auth.unauthenticated',
  'auth.forbidden',
  'account.notFound',
  'account.unknown',
  'account.inactive',
  'transaction.notFound',
  'transaction.initialExists',
  'transaction.initialCategory',
  'transaction.initialStatusFixed',
  'transaction.reconciled',
  'transaction.partOfTransfer',
  'transfer.notFound',
  'transfer.sameAccount',
  'transfer.initialStatus',
  'transfer.amountsDiffer',
  'transfer.rateMismatch',
  'transfer.rateOutOfRange',
  'transaction.exchangeRateRequired',
  'currency.unknown',
  'category.notFound',
  'category.unknown',
  'category.inactive',
  'category.parentUnknown',
  'category.parentInactive',
  'category.parentCycle',
  'category.nameTaken',
  'category.maxDepth',
  'budget.notFound',
  'budget.nameTaken',
  'budget.categoryRepeated',
  'budget.categoryOverlap',
  'recurringTransaction.notFound',
  'recurringTransaction.endBeforeStart',
  'recurringTransaction.inactive',
  'recurringTransaction.finished',
  'import.invalidFile',
  'import.invalidRow',
  'import.empty',
  'import.currencyMismatch',
  'import.matchInvalid',
  'configuration.unknown',
  'configuration.notFound',
  'configuration.alreadySet',
  'configuration.invalidValue',
  'configuration.baseCurrencyMissing',
  'conflict.version',
  'conflict.data',
  'server.error',
]
const fieldCodes = ['NotBlank', 'NotNull', 'NotEmpty', 'Size', 'Positive', 'Digits']

describe('error translation', () => {
  it.each(errorCodes)('has a message for the error code %s', (code) => {
    expect(hasErrorMessage(code)).toBe(true)
  })

  it.each(fieldCodes)('has a message for the field code %s', (code) => {
    expect(hasFieldMessage(code)).toBe(true)
  })

  it('translates by code and fills the args, never using the English detail', () => {
    const error = new ApiError({
      status: 422,
      code: 'transfer.amountsDiffer',
      args: { currencyCode: 'CRC' },
      requestId: 'req-1',
      detail: 'Amounts must be equal',
    })

    expect(translateError(error)).toBe('Both accounts are in CRC, so both amounts must be the same.')
  })

  it('translates a network failure', () => {
    const error = new ApiError({ status: 0, code: 'network.unavailable', requestId: 'req-1' })

    expect(translateError(error)).toMatch(/could not be reached/)
  })

  it("falls back to the backend's English text for an unknown code", () => {
    const error = new ApiError({
      status: 422,
      code: 'account.somethingNew',
      requestId: 'req-1',
      detail: 'Something new',
    })

    expect(translateError(error)).toBe('Something new')
  })

  it('falls back to the unexpected-error message for an unknown code without a text', () => {
    const error = new ApiError({ status: 422, code: 'account.somethingNew', requestId: 'req-1' })

    expect(translateError(error)).toMatch(/unexpected error/)
  })

  it('translates a field error with its limits', () => {
    expect(
      translateFieldError({
        code: 'Size',
        message: 'size must be between 1 and 120',
        args: { min: 1, max: 120 },
      }),
    ).toBe('Must be 1 to 120 characters long.')
  })

  it('translates a digits error with its limits', () => {
    expect(
      translateFieldError({
        code: 'Digits',
        message: 'numeric value out of bounds',
        args: { integer: 15, fraction: 4 },
      }),
    ).toBe('At most 15 digits before the decimal point and 4 after it.')
  })

  it("falls back to the backend's English text for an unknown field code", () => {
    expect(
      translateFieldError({ code: 'Email', message: 'must be a well-formed email address', args: {} }),
    ).toBe('must be a well-formed email address')
  })
})
