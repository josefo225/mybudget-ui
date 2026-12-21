import { useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { CategoryFields } from './CategoryFields.tsx'
import { categoryBody } from './categoryForm.ts'
import type { categoryAction } from './categoryRoute.ts'
import type { PlacedCategory } from './tree.ts'
import type { Category } from './types.ts'

type CategoryEditFormProps = {
  category: Category
  /** The parents it can move under (never itself or a descendant). */
  parents: PlacedCategory[]
}

/** Edits the category's name and description and moves it, sending the version it loaded. */
export function CategoryEditForm({ category, parents }: CategoryEditFormProps) {
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof categoryAction>({ key: `category-edit-${category.id}` })
  // The saved values as text, since a reload gives new objects.
  const savedValues = JSON.stringify([category.name, category.description ?? '', category.parentId])
  // The saved values (and version) the user changed: new ones (the form starts again) have none.
  const savedKey = `${category.version}:${savedValues}`
  const [changedFrom, setChangedFrom] = useState<string | null>(null)
  const changed = changedFrom === savedKey
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}

  // Save is only useful once a value differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const { name, description, parentId } = categoryBody(new FormData(event.currentTarget))
    const differs = JSON.stringify([name, description, parentId]) !== savedValues
    setChangedFrom(differs ? savedKey : null)
  }

  return (
    <section aria-labelledby="category-edit" className={page.card}>
      <h2 id="category-edit">
        <Icon name="edit" />
        {t('category.edit.title')}
      </h2>
      {/* A new version (saved here or elsewhere) shows the values as they are now. */}
      <fetcher.Form method="post" key={savedKey} onChange={handleChange} className={page.stackedForm}>
        <input type="hidden" name="intent" value="edit" />
        <input type="hidden" name="version" value={category.version} />
        <CategoryFields errors={errors} parents={parents} initial={category} />
        <div>
          <button type="submit" disabled={!changed || fetcher.state !== 'idle'}>
            <Icon name="save" />
            {t('category.edit.submit')}
          </button>
        </div>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('category.edit.saved')}</output>}
    </section>
  )
}
