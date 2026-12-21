import { describe, expect, it } from 'vitest'
import { formatDateTime } from './formatDateTime.ts'

const two = (value: number) => String(value).padStart(2, '0')

describe('formatDateTime', () => {
  it('shows a UTC timestamp as dd/mm/yy HH:mm in the browser’s time zone', () => {
    const iso = '2026-12-21T19:05:00Z'
    const local = new Date(iso)
    const expected =
      `${two(local.getDate())}/${two(local.getMonth() + 1)}/${two(local.getFullYear() % 100)} ` +
      `${two(local.getHours())}:${two(local.getMinutes())}`

    expect(formatDateTime(iso)).toBe(expected)
    expect(formatDateTime(iso)).toMatch(/^\d{2}\/\d{2}\/\d{2} \d{2}:\d{2}$/)
  })
})
