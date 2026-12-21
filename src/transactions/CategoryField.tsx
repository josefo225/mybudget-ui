import { useId, useRef, type ChangeEvent } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { pathLabel, type PlacedCategory } from '../categories/tree.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import type { Transaction } from './types.ts'

type CategoryFieldProps = {
  /** The open categories to offer, with their paths. */
  categories: PlacedCategory[]
  /** The saved category when editing (it may be closed since), or null. */
  current: Transaction['category']
  error: ApiFieldError | undefined
}

/** A category to offer: its id and own name (sent), and the text typed or picked to choose it. */
type Choice = { id: number; name: string; label: string }

/**
 * The category, searched by typing: the browser suggests the categories whose path contains
 * what was typed ("groc" → "Food › Groceries"). Only a suggestion picked as it is chooses one;
 * empty means no category, other text is refused before sending. The chosen id goes in
 * `categoryId`, and its own name in `categoryName` (the description when that is left blank).
 */
export function CategoryField({ categories, current, error }: CategoryFieldProps) {
  const ids = { input: useId(), list: useId(), hint: useId(), error: useId() }
  const refs = { id: useRef<HTMLInputElement>(null), name: useRef<HTMLInputElement>(null) }
  const open: Choice[] = categories.map(({ node, path }) => ({
    id: node.id,
    name: node.name,
    label: pathLabel(path),
  }))
  // A category closed after it was chosen: still offered, so saving keeps it.
  const closed: Choice[] =
    current && !open.some(({ id }) => id === current.id)
      ? [{ ...current, label: t('transactions.filter.closed', { name: current.name }) }]
      : []
  const choices = [...closed, ...open]
  const start = choices.find(({ id }) => id === current?.id)

  // Set in the same event, before the form's own change handler reads the hidden fields.
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const typed = input.value.trim()
    const choice = choices.find(({ label }) => label === typed)
    input.setCustomValidity(choice || typed === '' ? '' : t('transaction.categoryNotFound'))
    const [id, name] = [refs.id.current, refs.name.current]
    if (id && name) {
      id.value = choice ? String(choice.id) : ''
      name.value = choice?.name ?? ''
    }
  }

  return (
    <div className={page.field}>
      <label htmlFor={ids.input}>{t('transaction.category')}</label>
      <input
        id={ids.input}
        type="text"
        list={ids.list}
        autoComplete="off"
        defaultValue={start?.label ?? ''}
        onChange={handleChange}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${ids.hint} ${ids.error}` : ids.hint}
      />
      <datalist id={ids.list}>
        {choices.map(({ id, label }) => (
          <option key={id} value={label}>
            {label}
          </option>
        ))}
      </datalist>
      <input ref={refs.id} type="hidden" name="categoryId" defaultValue={start ? String(start.id) : ''} />
      <input ref={refs.name} type="hidden" name="categoryName" defaultValue={start?.name ?? ''} />
      <p id={ids.hint} className={page.hint}>
        {t('transaction.categoryHint')}
      </p>
      <FieldError id={ids.error} error={error} />
    </div>
  )
}
