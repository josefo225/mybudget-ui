import { describe, expect, it } from 'vitest'
import { testTree } from '../test/categories.ts'
import { canHaveChild, findPlaced, parentChoices, pathLabel, placeAll } from './tree.ts'

const ids = (placed: { node: { id: number } }[]) => placed.map(({ node }) => node.id)

describe('category tree', () => {
  it('places every category in drawing order with its path and level', () => {
    const placed = placeAll(testTree())

    expect(ids(placed)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(placed[5]).toMatchObject({ path: ['Home', 'Furniture', 'Room', 'Bed'], level: 4 })
  })

  it('finds a category, or null', () => {
    expect(findPlaced(testTree(), 5)?.path).toEqual(['Home', 'Furniture', 'Room'])
    expect(findPlaced(testTree(), 99)).toBeNull()
  })

  it('allows a subcategory only under an open category above the last level', () => {
    const [food, home, old] = testTree()
    const bed = findPlaced(testTree(), 6)

    expect(canHaveChild(food, 1)).toBe(true)
    expect(canHaveChild(home, 3)).toBe(true)
    expect(bed && canHaveChild(bed.node, bed.level)).toBe(false)
    expect(canHaveChild(old, 1)).toBe(false)
  })

  it('offers as parents the open categories that can take a child', () => {
    expect(ids(parentChoices(testTree()))).toEqual([1, 2, 3, 4, 5])
  })

  it('never offers a category moving under itself or its descendants, and keeps its current parent', () => {
    expect(ids(parentChoices(testTree(), { moving: 4, keep: 3 }))).toEqual([1, 2, 3])
    expect(ids(parentChoices(testTree(), { moving: 2, keep: 7 }))).toEqual([1, 3, 4, 5, 7])
  })

  it('writes a path with separators', () => {
    expect(pathLabel(['Home', 'Furniture'])).toBe('Home › Furniture')
  })
})
