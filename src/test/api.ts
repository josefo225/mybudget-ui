import type { Setting } from '../configuration/types.ts'
import { vi } from 'vitest'

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

/** A page of `totalElements` items, as the paged endpoints answer (the content doesn't matter). */
export function pageOf(totalElements: number) {
  return { content: [], page: { size: 1, number: 0, totalElements, totalPages: totalElements } }
}

/** Answers each API call with what `answer` gives for its URL (status 200, JSON). */
export function mockApi(answer: (url: URL) => unknown) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input) => jsonResponse(200, answer(new URL(String(input)))))
}

/** A request the fake backend saw: a JSON body parsed, a file upload as its FormData. */
export type ApiRequest = { method: string; url: URL; headers: Headers; body: unknown }

/**
 * Answers each API call with what `answer` gives for it: a Response as it is, anything else as
 * JSON with status 200. Also returns every request seen, to check what was sent.
 */
export function mockApiRequests(answer: (request: ApiRequest) => unknown) {
  const requests: ApiRequest[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const body: unknown =
      typeof init?.body === 'string'
        ? JSON.parse(init.body)
        : init?.body instanceof FormData
          ? init.body
          : undefined
    const request = {
      method: init?.method ?? 'GET',
      url: new URL(String(input)),
      headers: new Headers(init?.headers),
      body,
    }
    requests.push(request)
    const result = answer(request)
    return result instanceof Response ? result : jsonResponse(200, result)
  })
  return requests
}

/** The user's base currency as `GET /configuration` lists it. */
export const baseCurrencySetting: Setting = {
  name: 'baseCurrency',
  value: 'CRC',
  description: null,
  version: 0,
}

/** The currencies as `GET /currencies` lists them (USD and MXN share "$"). */
export const currencies = [
  { code: 'CRC', name: 'Costa Rican colón', symbol: '₡' },
  { code: 'MXN', name: 'Mexican peso', symbol: '$' },
  { code: 'USD', name: 'US dollar', symbol: '$' },
]

/** An empty page, as a paged list answers when nothing matches. */
export const emptyPage = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } }

/**
 * A user who finished signup and has nothing yet: `GET /configuration` has a base currency (so
 * the pages behind requireBaseCurrency open), the lists are empty.
 */
export function mockBaseCurrencySet() {
  return mockApi((url) => {
    if (url.pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (url.pathname.endsWith('/currencies')) return currencies
    if (url.pathname.endsWith('/accounts')) return emptyPage
    if (url.pathname.endsWith('/accounts/groups')) return []
    return {}
  })
}

/**
 * Text as Testing Library reads it from the page: spaces collapsed (e.g. the no-break space some
 * languages group digits with becomes a plain space). Use it for a getByText built from a formatter.
 */
export function asShown(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}
