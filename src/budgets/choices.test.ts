import { describe, expect, it } from 'vitest'
import { testTree } from '../test/categories.ts'
import { categoryChoices, overlaps } from './choices.ts'

describe('budget category choices', () => {
  it('offers the open categories in tree order, with their paths and ancestors', () => {
    const choices = categoryChoices(testTree())

    expect(choices.map(({ path }) => path.join(' › '))).toEqual([
      'Food',
      'Food › Groceries',
      'Home',
      'Home › Furniture',
      'Home › Furniture › Room',
      'Home › Furniture › Room › Bed',
    ])
    expect(choices.find(({ id }) => id === 6)?.ancestorIds).toEqual([3, 4, 5])
  })

  it('keeps a closed category that is in the budget', () => {
    const choices = categoryChoices(testTree(), [7])

    expect(choices.at(-1)).toEqual({ id: 7, path: ['Old'], active: false, ancestorIds: [] })
  })

  it('tells which categories cannot be together: the same, an ancestor or a descendant', () => {
    const byId = new Map(categoryChoices(testTree()).map((choice) => [choice.id, choice]))
    const choice = (id: number) => {
      const found = byId.get(id)
      if (!found) throw new Error(`No choice ${id}`)
      return found
    }
    const pair = (a: number, b: number) => overlaps(choice(a), choice(b))

    expect(pair(4, 4)).toBe(true)
    expect(pair(4, 3)).toBe(true)
    expect(pair(4, 6)).toBe(true)
    expect(pair(1, 3)).toBe(false)
    expect(pair(2, 4)).toBe(false)
  })
})
