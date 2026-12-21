import { describe, expect, it } from 'vitest'
import { currentSort, withParams } from './listParams.ts'

describe('currentSort', () => {
  it('reads property and direction', () => {
    expect(currentSort(new URLSearchParams('sort=email,desc'), 'name')).toEqual({
      property: 'email',
      direction: 'desc',
    })
  })

  it('is ascending without a direction', () => {
    expect(currentSort(new URLSearchParams('sort=email'), 'name')).toEqual({
      property: 'email',
      direction: 'asc',
    })
  })

  it("is the API's default without a sort", () => {
    expect(currentSort(new URLSearchParams(''), 'name')).toEqual({ property: 'name', direction: 'asc' })
  })
})

describe('withParams', () => {
  it('changes, adds and removes parameters, keeping the others', () => {
    expect(
      withParams(new URLSearchParams('name=a&page=2&sort=email'), {
        page: null,
        sort: 'name,desc',
        size: '50',
      }),
    ).toBe('?name=a&sort=name%2Cdesc&size=50')
  })
})
