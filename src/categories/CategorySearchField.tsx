import { useId, useRef, type ChangeEvent } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'

/** A category to offer: its id and own name (sent), and the text typed or picked to choose it. */
export type CategoryOption = { id: number; name: string; label: string }

type CategorySearchFieldProps = {
  label: string
  /** The categories to suggest, with the text that chooses each one (usually its path). */
  options: CategoryOption[]
  /** The category chosen when the field starts, or null. */
  initialId: number | null
  /** Shown under the field, read with it by screen readers. */
  hint?: string
  /** Whether a category must be chosen (otherwise empty means none). */
  required?: boolean
  error: ApiFieldError | undefined
  /** Called with the category chosen (null when none) and the text typed, as the text changes. */
  onChoose?: (id: number | null, typed: string) => void
  /** Called when the field loses the focus. */
  onBlur?: () => void
  /** Off, and not sent (e.g. while another filter rules it out). */
  disabled?: boolean
  /** The hidden fields' names, when a form has several of these (one per row). */
  names?: { id: string; name: string }
}

const DEFAULT_NAMES = { id: 'categoryId', name: 'categoryName' }

/**
 * A category, searched by typing: the browser suggests the categories whose text contains what
 * was typed ("groc" → "Food › Groceries"). Only a suggestion picked as it is chooses one; other
 * text is refused before sending. The chosen id goes in `categoryId`, and its own name in
 * `categoryName` (or the `names` given).
 */
export function CategorySearchField({
  label,
  options,
  initialId,
  hint,
  required,
  error,
  onChoose,
  onBlur,
  disabled,
  names = DEFAULT_NAMES,
}: CategorySearchFieldProps) {
  const ids = { input: useId(), list: useId(), hint: useId(), error: useId() }
  const refs = { id: useRef<HTMLInputElement>(null), name: useRef<HTMLInputElement>(null) }
  const start = options.find(({ id }) => id === initialId)
  const describedBy = [hint ? ids.hint : '', error ? ids.error : ''].filter(Boolean).join(' ')

  // Set in the same event, before the form's own change handler reads the hidden fields.
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const typed = input.value.trim()
    const option = options.find((item) => item.label === typed)
    input.setCustomValidity(option || typed === '' ? '' : t('categorySearch.notFound'))
    const [id, name] = [refs.id.current, refs.name.current]
    if (id && name) {
      id.value = option ? String(option.id) : ''
      name.value = option?.name ?? ''
    }
    onChoose?.(option?.id ?? null, typed)
  }

  return (
    <div className={page.field}>
      <label htmlFor={ids.input}>{label}</label>
      <input
        id={ids.input}
        type="text"
        list={ids.list}
        autoComplete="off"
        required={required}
        disabled={disabled}
        defaultValue={start?.label ?? ''}
        onChange={handleChange}
        onBlur={onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      <datalist id={ids.list}>
        {options.map((option) => (
          <option key={option.id} value={option.label}>
            {option.label}
          </option>
        ))}
      </datalist>
      <input
        ref={refs.id}
        type="hidden"
        name={names.id}
        disabled={disabled}
        defaultValue={start ? String(start.id) : ''}
      />
      <input
        ref={refs.name}
        type="hidden"
        name={names.name}
        disabled={disabled}
        defaultValue={start?.name ?? ''}
      />
      {hint && (
        <p id={ids.hint} className={page.hint}>
          {hint}
        </p>
      )}
      <FieldError id={ids.error} error={error} />
    </div>
  )
}
