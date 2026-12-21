import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { EmptyState } from '../components/EmptyState.tsx'
import { Icon } from '../components/Icon.tsx'
import { activeFilter } from '../components/listParams.ts'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { categoriesLoader } from './categoriesLoader.ts'
import { CategoryFilters } from './CategoryFilters.tsx'
import { CategoryTree } from './CategoryTree.tsx'

/** The category tree, filtered by the URL. */
export function CategoriesPage() {
  const { tree } = useLoaderData<typeof categoriesLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const title = t('categories.title')
  // The default view (open categories, no name) has its own empty message.
  const filtered = Boolean(searchParams.get('name')) || activeFilter(searchParams) !== 'true'

  return (
    <>
      <title>{pageTitle(title)}</title>
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
        <Link to="/categories/new" state={backState(location)} className={page.actionLink}>
          <Icon name="plus" />
          {t('categories.new')}
        </Link>
      </div>
      {/* A new URL (search, clear) resets the form to its values. */}
      <CategoryFilters key={searchParams.toString()} />
      {tree.length > 0 ? (
        <CategoryTree nodes={tree} label={title} />
      ) : (
        <EmptyState text={filtered ? t('categories.empty.filtered') : t('categories.empty.none')} />
      )}
    </>
  )
}
