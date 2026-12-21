import { Link, useSearchParams } from 'react-router'
import { currentSort, withParams } from './listParams.ts'

type SortHeaderProps = {
  property: string
  label: string
  /** The property the API sorts by when the URL has no sort. */
  defaultProperty: string
}

/** A column header that sorts by its property; a second click reverses the order. */
export function SortHeader({ property, label, defaultProperty }: SortHeaderProps) {
  const [searchParams] = useSearchParams()
  const sort = currentSort(searchParams, defaultProperty)
  const sorted = sort.property === property
  const next = sorted && sort.direction === 'asc' ? 'desc' : 'asc'

  return (
    <th scope="col" aria-sort={sorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}>
      <Link to={withParams(searchParams, { sort: `${property},${next}`, page: null })}>
        {label}
        {sorted && <span aria-hidden="true">{sort.direction === 'asc' ? ' ▲' : ' ▼'}</span>}
      </Link>
    </th>
  )
}
