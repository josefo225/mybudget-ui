import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { EmptyState } from '../components/EmptyState.tsx'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { formatAmount, formatDate } from '../money/format.ts'
import { ExpensesFilters } from './ExpensesFilters.tsx'
import { includesClosed, type expensesLoader } from './expensesLoader.ts'
import styles from './ExpensesPage.module.css'
import type { ExpenseCategory } from './types.ts'

/** A category of the tree in drawing order (each parent before its children), with its level. */
type ExpenseRow = { category: ExpenseCategory; level: number }

function rowsOf(categories: ExpenseCategory[], level = 1): ExpenseRow[] {
  return categories.flatMap((category) => [{ category, level }, ...rowsOf(category.children, level + 1)])
}

const LEVEL_CLASS: Record<number, string | undefined> = {
  2: styles.level2,
  3: styles.level3,
  4: styles.level4,
}

/**
 * What was spent in each category between two dates, as the backend calculated it: every level
 * has its own amount (its subcategories included), plus "No category" and the total. Each
 * category links to its transactions with the same filters.
 */
export function ExpensesPage() {
  const { report, accounts, account } = useLoaderData<typeof expensesLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const title = t('expenses.title')
  const money = (amount: string) => formatAmount(amount, report.currency)
  const rows = rowsOf(report.categories)
  const empty = rows.length === 0 && report.uncategorized === null

  // The transactions behind a row: the same dates and account (with its subcategories, as the API does).
  function transactionsLink(filter: Record<string, string>) {
    const params = new URLSearchParams({ ...filter, dateFrom: report.dateFrom, dateTo: report.dateTo })
    if (account) {
      params.set('accountId', String(account.id))
    }
    return `/transactions?${params.toString()}`
  }

  return (
    <>
      <title>{pageTitle(title)}</title>
      <h1>{title}</h1>
      {/* A new URL resets the filters to its values. */}
      <ExpensesFilters
        key={searchParams.toString()}
        accounts={accounts}
        dateFrom={report.dateFrom}
        dateTo={report.dateTo}
      />
      {empty ? (
        <EmptyState
          text={t('expenses.empty', { from: formatDate(report.dateFrom), to: formatDate(report.dateTo) })}
        />
      ) : (
        <>
          <p className={page.hint}>
            {account
              ? t('expenses.inAccount', { code: report.currency.code, name: account.name })
              : t(includesClosed(searchParams) ? 'expenses.inBaseWithClosed' : 'expenses.inBase', {
                  code: report.currency.code,
                })}{' '}
            {t('expenses.hint')}
          </p>
          <div className={listStyles.tableScroll}>
            <table aria-label={title}>
              <thead>
                <tr>
                  <th scope="col">{t('expenses.column.category')}</th>
                  <th scope="col" className={listStyles.numeric}>
                    {t('expenses.column.spent')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ category, level }) => (
                  <tr key={category.id}>
                    <th
                      scope="row"
                      className={[
                        LEVEL_CLASS[level],
                        category.children.length > 0 ? styles.parent : undefined,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <Link
                        to={transactionsLink({ categoryId: String(category.id) })}
                        state={backState(location)}
                      >
                        {category.name}
                      </Link>
                      {!category.active && ` ${t('expenses.closedTag')}`}
                    </th>
                    <td className={listStyles.numeric}>{money(category.spent)}</td>
                  </tr>
                ))}
                {report.uncategorized !== null && (
                  <tr>
                    <th scope="row">
                      <Link to={transactionsLink({ uncategorized: 'true' })} state={backState(location)}>
                        {t('expenses.uncategorized')}
                      </Link>
                    </th>
                    <td className={listStyles.numeric}>{money(report.uncategorized)}</td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">{t('expenses.total')}</th>
                  <td className={listStyles.numeric}>{money(report.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </>
  )
}
