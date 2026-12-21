import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { backState } from '../components/backTo.ts'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { CategoryActiveForm } from './CategoryActiveForm.tsx'
import { CategoryEditForm } from './CategoryEditForm.tsx'
import type { categoryLoader } from './categoryRoute.ts'
import { canHaveChild, pathLabel } from './tree.ts'

/** One category: details, edit and move, its subcategories and, last, close / reopen. */
export function CategoryPage() {
  const { category, ancestors, level, children, parents } = useLoaderData<typeof categoryLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const addChild = canHaveChild({ ...category, children }, level)

  return (
    <>
      <title>{pageTitle(category.name, t('categories.title'))}</title>
      <BackLink to="/categories" label={t('categories.back')} />
      <h1>
        {category.name}
        {!category.active && ' '}
        {!category.active && <span className={page.tag}>{t('category.closedTag')}</span>}
      </h1>
      {/* After creating the category (see newCategoryAction). */}
      {searchParams.has('created') && (
        <output className={page.saved}>{t('category.createdMessage', { name: category.name })}</output>
      )}
      <dl className={page.details}>
        <dt>{t('category.under')}</dt>
        <dd>{ancestors.length > 0 ? pathLabel(ancestors) : t('category.topLevel')}</dd>
        <dt>{t('category.description')}</dt>
        <dd>{category.description ?? '—'}</dd>
        <dt>{t('category.status')}</dt>
        <dd>
          {category.active ? (
            <Badge tone="success">{t('categories.open')}</Badge>
          ) : (
            <Badge tone="neutral">{t('categories.closed')}</Badge>
          )}
        </dd>
      </dl>

      <CategoryEditForm category={category} parents={parents} />

      <section aria-labelledby="category-children" className={page.card}>
        <h2 id="category-children">
          <Icon name="categories" />
          {t('category.children.title')}
        </h2>
        {children.length > 0 ? (
          <ul>
            {children.map((child) => (
              <li key={child.id}>
                <Link to={`/categories/${child.id}`} state={backState(location)}>
                  {child.name}
                </Link>
                {!child.active && ' '}
                {!child.active && <Badge tone="neutral">{t('categories.closed')}</Badge>}
              </li>
            ))}
          </ul>
        ) : (
          <p className={page.hint}>{t('category.children.none')}</p>
        )}
        {addChild ? (
          <p>
            <Link
              to={`/categories/new?parent=${category.id}`}
              state={backState(location)}
              className={page.actionLink}
            >
              <Icon name="plus" />
              {t('categories.addChild')}
            </Link>
          </p>
        ) : (
          <p className={page.hint}>
            {category.active ? t('category.children.lastLevel') : t('category.children.closed')}
          </p>
        )}
      </section>

      {/* Last: closing also closes every subcategory. */}
      <CategoryActiveForm category={category} hasChildren={children.length > 0} />
    </>
  )
}
