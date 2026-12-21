import { Link, useSearchParams } from 'react-router'
import type { Page } from '../api/types.ts'
import { t } from '../i18n/t.ts'
import { withParams } from './listParams.ts'
import styles from './ListPage.module.css'

type PaginationProps = {
  page: Page<unknown>['page']
}

/** "Page 2 of 5" with previous / next links that keep the list's other parameters. */
export function Pagination({ page }: PaginationProps) {
  const [searchParams] = useSearchParams()
  if (page.totalElements === 0) {
    return null
  }
  return (
    <nav aria-label={t('pagination.label')} className={styles.pagination}>
      <span>
        {t('pagination.status', {
          page: page.number + 1,
          pages: page.totalPages,
          total: page.totalElements,
        })}
      </span>
      {page.number > 0 && (
        <Link to={withParams(searchParams, { page: String(page.number - 1) })}>
          {t('pagination.previous')}
        </Link>
      )}
      {page.number + 1 < page.totalPages && (
        <Link to={withParams(searchParams, { page: String(page.number + 1) })}>{t('pagination.next')}</Link>
      )}
    </nav>
  )
}
