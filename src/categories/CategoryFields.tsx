import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pathLabel, type PlacedCategory } from './tree.ts'

type CategoryFieldsProps = {
  /** The API's field errors, by field name. */
  errors: Partial<Record<string, ApiFieldError>>
  /** The parents to offer, with their paths. */
  parents: PlacedCategory[]
  /** The starting values: the saved ones when editing, the chosen parent for a new one. */
  initial: { name?: string; description?: string | null; parentId: number | null }
}

/** A category's name, description and parent (a top-level category has none). */
export function CategoryFields({ errors, parents, initial }: CategoryFieldsProps) {
  const ids = {
    name: useId(),
    nameError: useId(),
    description: useId(),
    descriptionError: useId(),
    parent: useId(),
    parentError: useId(),
  }
  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.name}>{t('category.name')}</label>
        <input
          id={ids.name}
          name="name"
          autoComplete="off"
          required
          maxLength={120}
          defaultValue={initial.name}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? ids.nameError : undefined}
        />
        <FieldError id={ids.nameError} error={errors.name} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.description}>{t('category.description')}</label>
        <input
          id={ids.description}
          name="description"
          autoComplete="off"
          maxLength={255}
          defaultValue={initial.description ?? ''}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? ids.descriptionError : undefined}
        />
        <FieldError id={ids.descriptionError} error={errors.description} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.parent}>{t('category.parent')}</label>
        <select
          id={ids.parent}
          name="parentId"
          defaultValue={initial.parentId === null ? '' : String(initial.parentId)}
          aria-invalid={errors.parentId ? true : undefined}
          aria-describedby={errors.parentId ? ids.parentError : undefined}
        >
          <option value="">{t('category.noParent')}</option>
          {parents.map(({ node, path }) => (
            <option key={node.id} value={node.id}>
              {node.active ? pathLabel(path) : t('category.closedOption', { path: pathLabel(path) })}
            </option>
          ))}
        </select>
        <FieldError id={ids.parentError} error={errors.parentId} />
      </div>
    </>
  )
}
