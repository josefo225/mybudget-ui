import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import type { categoryAction } from './categoryRoute.ts'
import type { Category } from './types.ts'

type CategoryActiveFormProps = {
  category: Category
  /** Closing closes the subcategories too: the dialog says so. */
  hasChildren: boolean
}

/** Close (asks first) or reopen the category; reopening needs an open parent. */
export function CategoryActiveForm({ category, hasChildren }: CategoryActiveFormProps) {
  const fetcher = useFetcher<typeof categoryAction>({ key: `category-active-${category.id}` })
  const busy = fetcher.state !== 'idle'
  const result = fetcher.data

  return (
    <section aria-labelledby="category-status" className={`${page.card} ${page.dangerZone}`}>
      <h2 id="category-status">
        <Icon name="power" />
        {t('category.statusTitle')}
      </h2>
      {category.active ? (
        <ConfirmButton
          label={t('category.close')}
          icon="power"
          title={t('category.close.title', { name: category.name })}
          message={hasChildren ? t('category.close.textWithChildren') : t('category.close.text')}
          confirmLabel={t('category.close')}
          disabled={busy}
          onConfirm={() =>
            fetcher.submit(
              { intent: 'setActive', active: 'false', version: String(category.version) },
              { method: 'post' },
            )
          }
        />
      ) : (
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="setActive" />
          <input type="hidden" name="active" value="true" />
          <input type="hidden" name="version" value={category.version} />
          <button type="submit" disabled={busy}>
            <Icon name="power" />
            {t('category.reopen')}
          </button>
        </fetcher.Form>
      )}
      {!category.active && <p className={page.hint}>{t('category.reopen.hint')}</p>}
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={page.saved}>
          {category.active ? t('category.saved.open') : t('category.saved.closed')}
        </output>
      )}
    </section>
  )
}
