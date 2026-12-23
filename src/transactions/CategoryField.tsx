import type { ApiFieldError } from '../api/ApiError.ts'
import { CategorySearchField, type CategoryOption } from '../categories/CategorySearchField.tsx'
import { pathLabel, type PlacedCategory } from '../categories/tree.ts'
import { t } from '../i18n/t.ts'
import type { Transaction } from './types.ts'

type CategoryFieldProps = {
  /** The open categories to offer, with their paths. */
  categories: PlacedCategory[]
  /** The saved category when editing (it may be closed since), or null. */
  current: Transaction['category']
  error: ApiFieldError | undefined
}

/**
 * A transaction's category, searched by typing; empty means no category. Its own name also goes
 * in `categoryName` (the description when that is left blank).
 */
export function CategoryField({ categories, current, error }: CategoryFieldProps) {
  const open: CategoryOption[] = categories.map(({ node, path }) => ({
    id: node.id,
    name: node.name,
    label: pathLabel(path),
  }))
  // A category closed after it was chosen: still offered, so saving keeps it.
  const closed: CategoryOption[] =
    current && !open.some(({ id }) => id === current.id)
      ? [{ ...current, label: t('transactions.filter.closed', { name: current.name }) }]
      : []

  return (
    <CategorySearchField
      label={t('transaction.category')}
      options={[...closed, ...open]}
      initialId={current?.id ?? null}
      hint={t('transaction.categoryHint')}
      error={error}
    />
  )
}
