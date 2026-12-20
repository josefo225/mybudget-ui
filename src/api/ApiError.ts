/** A field's error in a `request.validation` answer: the rule that failed and its limits. */
export type ApiFieldError = {
  code: string
  message: string
  args: Record<string, unknown>
}

type ApiErrorFields = {
  status: number
  code: string
  requestId: string
  args?: Record<string, unknown>
  fieldErrors?: Record<string, ApiFieldError>
  detail?: string
}

/**
 * Every failed API call, as the backend describes it (RFC 9457 Problem Details with `code`,
 * `args`, `errors` and `requestId`). `status` 0 means the backend could not be reached.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly args: Record<string, unknown>
  readonly fieldErrors: Record<string, ApiFieldError>
  readonly requestId: string
  /** English text from the backend: only a fallback for a code without a translation. */
  readonly detail: string | undefined

  constructor({ status, code, requestId, args = {}, fieldErrors = {}, detail }: ApiErrorFields) {
    super(`${status} ${code}`)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
    this.args = args
    this.fieldErrors = fieldErrors
    this.detail = detail
  }

  /** Reads a Problem Details body; anything missing or malformed gets a safe default. */
  static fromResponse(status: number, body: unknown, sentRequestId: string): ApiError {
    const problem = isRecord(body) ? body : {}
    return new ApiError({
      status,
      code: typeof problem.code === 'string' ? problem.code : defaultCode(status),
      requestId: typeof problem.requestId === 'string' ? problem.requestId : sentRequestId,
      args: isRecord(problem.args) ? problem.args : {},
      fieldErrors: readFieldErrors(problem.errors),
      detail: typeof problem.detail === 'string' ? problem.detail : undefined,
    })
  }
}

function defaultCode(status: number): string {
  if (status === 401) return 'auth.unauthenticated'
  if (status === 403) return 'auth.forbidden'
  if (status >= 400 && status < 500) return 'request.invalid'
  return 'server.error'
}

function readFieldErrors(errors: unknown): Record<string, ApiFieldError> {
  if (!isRecord(errors)) {
    return {}
  }
  const fieldErrors: Record<string, ApiFieldError> = {}
  for (const [field, value] of Object.entries(errors)) {
    if (isRecord(value) && typeof value.code === 'string') {
      fieldErrors[field] = {
        code: value.code,
        message: typeof value.message === 'string' ? value.message : '',
        args: isRecord(value.args) ? value.args : {},
      }
    }
  }
  return fieldErrors
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
