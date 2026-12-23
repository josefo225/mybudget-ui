import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { userManager } from '../auth/userManager.ts'
import { fakeUser, logInAs } from '../test/auth.ts'
import { api } from './api.ts'
import { ApiError } from './ApiError.ts'

const base = 'http://mybudget.test/api/v1'

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function mockFetch(...responses: Response[]) {
  const fetchMock = vi.spyOn(globalThis, 'fetch')
  for (const response of responses) {
    fetchMock.mockResolvedValueOnce(response)
  }
  return fetchMock
}

function sentRequest(fetchMock: ReturnType<typeof mockFetch>, call = 0) {
  const [url, init] = fetchMock.mock.calls[call]
  return { url: String(url), init: init ?? {}, headers: new Headers(init?.headers) }
}

async function apiErrorFrom(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.catch((caught: unknown) => caught)
  if (!(error instanceof ApiError)) {
    throw new Error(`Expected an ApiError, got ${String(error)}`)
  }
  return error
}

describe('api', () => {
  beforeEach(async () => {
    await logInAs(fakeUser())
  })

  it('sends a GET with the token, a request id and the query, and reads the JSON', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { content: [] }))
    const user = await userManager.getUser()

    const data = await api.get('/accounts', {
      query: { name: 'sav', active: true, bank: '', page: undefined },
    })

    expect(data).toEqual({ content: [] })
    const { url, init, headers } = sentRequest(fetchMock)
    expect(url).toBe(`${base}/accounts?name=sav&active=true`)
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe(`Bearer ${user?.access_token}`)
    expect(headers.get('X-Request-Id')).toMatch(/^[0-9a-f-]{36}$/)
    expect(headers.get('Content-Type')).toBeNull()
    expect(headers.get('Idempotency-Key')).toBeNull()
    expect(init.body).toBeUndefined()
  })

  it('sends a new request id with every request', async () => {
    const fetchMock = mockFetch(jsonResponse(200, {}), jsonResponse(200, {}))

    await api.get('/accounts')
    await api.get('/accounts')

    expect(sentRequest(fetchMock, 0).headers.get('X-Request-Id')).not.toBe(
      sentRequest(fetchMock, 1).headers.get('X-Request-Id'),
    )
  })

  it('sends the body as JSON', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { active: false }))

    await api.patch('/accounts/1/active', { active: false, version: 3 })

    const { init, headers } = sentRequest(fetchMock)
    expect(init.method).toBe('PATCH')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init.body).toBe('{"active":false,"version":3}')
  })

  it('sends a file upload as the form data, leaving its Content-Type to the browser', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { rows: [] }))
    const form = new FormData()
    form.append('format', 'CUSTOM')
    form.append('file', new File(['date,description'], 'bank.csv', { type: 'text/csv' }))

    await api.upload('/accounts/1/imports/preview', form)

    const { url, init, headers } = sentRequest(fetchMock)
    expect(url).toBe(`${base}/accounts/1/imports/preview`)
    expect(init.method).toBe('POST')
    expect(init.body).toBe(form)
    expect(headers.get('Content-Type')).toBeNull()
    expect(headers.get('Authorization')).toMatch(/^Bearer /)
  })

  it('sends the idempotency key of a create', async () => {
    const fetchMock = mockFetch(jsonResponse(201, { id: 7 }))
    const key = '5b8f0d2e-3c1a-4e7b-9f60-2d4c8a1b3e90'

    await api.post('/transactions', { accountId: 1, amount: '150.25' }, { idempotencyKey: key })

    const { init, headers } = sentRequest(fetchMock)
    expect(init.method).toBe('POST')
    expect(headers.get('Idempotency-Key')).toBe(key)
    expect(init.body).toBe('{"accountId":1,"amount":"150.25"}')
  })

  it('accepts an empty answer to a DELETE', async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }))

    await expect(api.delete('/transactions/7')).resolves.toBeUndefined()
    expect(sentRequest(fetchMock).init.method).toBe('DELETE')
  })

  it('passes the signal, so leaving the page cancels the request', async () => {
    const fetchMock = mockFetch(jsonResponse(200, {}))
    const controller = new AbortController()

    await api.get('/accounts', { signal: controller.signal })

    expect(sentRequest(fetchMock).init.signal).toBe(controller.signal)
  })

  it('turns a Problem Details answer into an ApiError', async () => {
    mockFetch(
      jsonResponse(422, {
        status: 422,
        detail: 'Amounts must be equal',
        code: 'transfer.amountsDiffer',
        args: { currencyCode: 'CRC' },
        requestId: 'req-1',
      }),
    )

    const error = await apiErrorFrom(api.post('/transfers', { fromAmount: '1', toAmount: '2' }))

    expect(error).toMatchObject({
      status: 422,
      code: 'transfer.amountsDiffer',
      args: { currencyCode: 'CRC' },
      requestId: 'req-1',
      detail: 'Amounts must be equal',
      fieldErrors: {},
    })
  })

  it('reads the field errors of a validation error', async () => {
    mockFetch(
      jsonResponse(400, {
        code: 'request.validation',
        requestId: 'req-2',
        errors: {
          name: { code: 'NotBlank', message: 'must not be blank' },
          currencyCode: {
            code: 'Size',
            message: 'size must be between 3 and 3',
            args: { min: 3, max: 3 },
          },
        },
      }),
    )

    const error = await apiErrorFrom(api.post('/accounts', {}))

    expect(error.fieldErrors).toEqual({
      name: { code: 'NotBlank', message: 'must not be blank', args: {} },
      currencyCode: {
        code: 'Size',
        message: 'size must be between 3 and 3',
        args: { min: 3, max: 3 },
      },
    })
  })

  it('uses its own request id and a code from the status when the body is not Problem Details', async () => {
    const fetchMock = mockFetch(new Response('<html>Bad gateway</html>', { status: 502 }))

    const error = await apiErrorFrom(api.get('/accounts'))

    expect(error).toMatchObject({ status: 502, code: 'server.error', detail: undefined })
    expect(error.requestId).toBe(sentRequest(fetchMock).headers.get('X-Request-Id'))
  })

  it('logs a code without a translation', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockFetch(jsonResponse(422, { code: 'account.somethingNew', requestId: 'req-3' }))

    await apiErrorFrom(api.get('/accounts'))

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('account.somethingNew'))
  })

  it('fails with network.unavailable when the backend cannot be reached', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    const error = await apiErrorFrom(api.get('/accounts'))

    expect(error).toMatchObject({ status: 0, code: 'network.unavailable' })
    expect(error.requestId).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('lets a cancelled request fail as cancelled', async () => {
    const controller = new AbortController()
    controller.abort()
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('Aborted', 'AbortError'))

    await expect(api.get('/accounts', { signal: controller.signal })).rejects.toThrow('Aborted')
  })

  it('on a 401 renews the token once and repeats the request with the new one', async () => {
    const renewed = fakeUser()
    const signinSilent = vi.spyOn(userManager, 'signinSilent').mockResolvedValue(renewed)
    const fetchMock = mockFetch(
      jsonResponse(401, { code: 'auth.unauthenticated' }),
      jsonResponse(200, { id: 1 }),
    )

    await expect(api.get('/accounts/1')).resolves.toEqual({ id: 1 })

    expect(signinSilent).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(sentRequest(fetchMock, 1).headers.get('Authorization')).toBe(`Bearer ${renewed.access_token}`)
  })

  it('sends the user to the login when the renewal fails', async () => {
    vi.spyOn(userManager, 'signinSilent').mockRejectedValue(new Error('invalid_grant'))
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    const fetchMock = mockFetch(jsonResponse(401, { code: 'auth.unauthenticated' }))

    void api.get('/accounts')

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledWith({ state: '/' }))
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('sends the user to the login when the renewed token is refused too', async () => {
    vi.spyOn(userManager, 'signinSilent').mockResolvedValue(fakeUser())
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    mockFetch(
      jsonResponse(401, { code: 'auth.unauthenticated' }),
      jsonResponse(401, { code: 'auth.unauthenticated' }),
    )

    void api.get('/accounts')

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledOnce())
  })

  it('on a 403 renews the token (to read the current roles) and fails with auth.forbidden', async () => {
    const signinSilent = vi
      .spyOn(userManager, 'signinSilent')
      .mockResolvedValue(fakeUser({ roles: ['ADMIN'] }))
    const fetchMock = mockFetch(jsonResponse(403, { code: 'auth.forbidden', requestId: 'req-4' }))

    const error = await apiErrorFrom(api.get('/accounts'))

    expect(error).toMatchObject({ status: 403, code: 'auth.forbidden' })
    expect(signinSilent).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
