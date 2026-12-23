import { login, userManager } from '../auth/userManager.ts'
import { config } from '../config.ts'
import { hasErrorMessage, hasFieldMessage } from '../i18n/errors.ts'
import { ApiError } from './ApiError.ts'

/** Query parameters; empty values (undefined, null, '') are left out. */
export type Query = Record<string, string | number | boolean | undefined | null>

type RequestOptions = {
  query?: Query
  /** The loader's or action's `request.signal`: leaving the page cancels the request. */
  signal?: AbortSignal
  /**
   * Sent as the `Idempotency-Key` header (creating a transaction or a transfer): a UUID made once
   * per user action and reused on every retry of it, so a retry never creates a duplicate.
   */
  idempotencyKey?: string
}

const baseUrl = `${config.apiUrl}/api/v1`

/**
 * The mybudget backend's API. Every call sends the access token and a new X-Request-Id, and fails
 * with an ApiError. Response types are written by hand from docs/mybudget-api.md and trusted.
 */
export const api = {
  get: <T>(path: string, options?: RequestOptions) => requestJson<T>('GET', path, undefined, options),
  post: <T>(path: string, body: unknown, options?: RequestOptions) =>
    requestJson<T>('POST', path, body, options),
  put: <T>(path: string, body: unknown, options?: RequestOptions) =>
    requestJson<T>('PUT', path, body, options),
  patch: <T>(path: string, body: unknown, options?: RequestOptions) =>
    requestJson<T>('PATCH', path, body, options),
  /** Sends a file upload (`multipart/form-data`): the browser sets its Content-Type with the boundary. */
  upload: <T>(path: string, body: FormData, options?: RequestOptions) =>
    requestJson<T>('POST', path, body, options),
  delete: async (path: string, options?: RequestOptions): Promise<void> => {
    await request('DELETE', path, undefined, options)
  },
}

async function requestJson<T>(method: string, path: string, body: unknown, options?: RequestOptions) {
  const response = await request(method, path, body, options)
  const data: T = await response.json()
  return data
}

async function request(
  method: string,
  path: string,
  body: unknown,
  options: RequestOptions = {},
): Promise<Response> {
  const user = await userManager.getUser()
  let { response, requestId } = await send(method, path, body, options, user?.access_token)

  if (response.status === 401) {
    // The token expired or was refused: renew it once and repeat the request.
    const renewed = await renewSilently()
    if (renewed) {
      ;({ response, requestId } = await send(method, path, body, options, renewed.access_token))
    }
    if (response.status === 401) {
      await login(window.location.pathname + window.location.search)
      // The browser is leaving for gatekeeper's login: this request never ends.
      return new Promise<never>(() => {})
    }
  }

  if (response.status === 403) {
    // The roles may have changed: a fresh token lets the layout show "no access".
    await renewSilently()
  }

  if (!response.ok) {
    const problem: unknown = await response.json().catch(() => undefined)
    throw logUntranslated(ApiError.fromResponse(response.status, problem, requestId))
  }
  return response
}

async function send(
  method: string,
  path: string,
  body: unknown,
  { query, signal, idempotencyKey }: RequestOptions,
  accessToken: string | undefined,
): Promise<{ response: Response; requestId: string }> {
  const requestId = crypto.randomUUID()
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Request-Id': requestId }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }
  const upload = body instanceof FormData
  if (body !== undefined && !upload) {
    headers['Content-Type'] = 'application/json'
  }
  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey
  }
  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: upload || body === undefined ? body : JSON.stringify(body),
      signal,
    })
    return { response, requestId }
  } catch (error) {
    if (signal?.aborted) {
      throw error
    }
    // The backend is down, the network is gone or CORS refused the request.
    throw new ApiError({ status: 0, code: 'network.unavailable', requestId })
  }
}

function buildUrl(path: string, query: Query = {}): string {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.append(name, String(value))
    }
  }
  const search = params.toString()
  return `${baseUrl}${path}${search ? `?${search}` : ''}`
}

async function renewSilently() {
  try {
    return await userManager.signinSilent()
  } catch {
    return null
  }
}

/** A code without a translation shows the backend's English text: log it so it gets one. */
function logUntranslated(error: ApiError): ApiError {
  if (!hasErrorMessage(error.code)) {
    console.warn(`No translation for error code ${error.code} (request ${error.requestId})`)
  }
  for (const [field, fieldError] of Object.entries(error.fieldErrors)) {
    if (!hasFieldMessage(fieldError.code)) {
      console.warn(`No translation for field error code ${fieldError.code} (field ${field})`)
    }
  }
  return error
}
