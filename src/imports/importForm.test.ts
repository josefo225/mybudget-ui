import { describe, expect, it } from 'vitest'
import { importBody } from './importForm.ts'

const read = {
  date: '2026-12-15',
  description: 'Salary',
  type: 'INFLOW',
  amount: '500000.0000',
  exchangeRate: null,
  categoryId: 3,
  bankReference: null,
  bankDescription: null,
}

function form(fields: [string, string][]) {
  const data = new FormData()
  for (const [name, value] of fields) {
    data.append(name, value)
  }
  return data
}

describe('import body', () => {
  it('sends a matched row as read, and a row to create with what the user gave', () => {
    const body = importBody(
      form([
        ['exchangeRate', '1,510.25'],
        ['row', JSON.stringify(read)],
        ['include', '0'],
        ['transactionId-0', '7'],
        ['description-0', 'Ignored'],
        ['row', JSON.stringify(read)],
        ['include', '1'],
        ['description-1', ''],
        ['categoryId-1', ''],
        ['row', JSON.stringify(read)],
      ]),
    )

    expect(body).toEqual({
      exchangeRate: '1510.25',
      rows: [
        { ...read, transactionId: 7 },
        { ...read, description: 'Salary', categoryId: null, transactionId: null },
      ],
    })
  })

  it('leaves the rate out when none is asked', () => {
    expect(importBody(form([])).exchangeRate).toBeUndefined()
  })
})
