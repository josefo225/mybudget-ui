import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Badge } from '../components/Badge.tsx'
import { EmptyState } from '../components/EmptyState.tsx'
import { Icon } from '../components/Icon.tsx'
import { activeFilter } from '../components/listParams.ts'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { SortHeader } from '../components/SortHeader.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { formatAmount } from '../money/format.ts'
import { BudgetFilters } from './BudgetFilters.tsx'
import type { budgetsLoader } from './budgetsLoader.ts'
import { PERIOD_LABELS } from './period.ts'

/** The API's default sort for budgets. */
const DEFAULT_SORT = 'name'

/** The user's budgets with their planned totals, filtered, sorted and paged by the URL. */
export function BudgetsPage() {
  const { budgets, base } = useLoaderData<typeof budgetsLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const title = t('budgets.title')
  // The default view (open budgets, no name) has its own empty message.
  const filtered = Boolean(searchParams.get('name')) || activeFilter(searchParams) !== 'true'

  return (
    <>
      <title>{pageTitle(title)}</title>
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
        <Link to="/budgets/new" state={backState(location)} className={page.actionLink}>
          <Icon name="plus" />
          {t('budgets.new')}
        </Link>
      </div>
      {/* A new URL (search, clear) resets the form to its values. */}
      <BudgetFilters key={searchParams.toString()} />
      {budgets.content.length > 0 ? (
        <>
          <p className={page.hint}>{t('budgets.amountsHint', { code: base.code })}</p>
          <div className={listStyles.tableScroll}>
            <table aria-label={title}>
              <thead>
                <tr>
                  <SortHeader
                    property="name"
                    label={t('budgets.column.name')}
                    defaultProperty={DEFAULT_SORT}
                  />
                  <SortHeader
                    property="period"
                    label={t('budgets.column.period')}
                    defaultProperty={DEFAULT_SORT}
                  />
                  <th scope="col" className={listStyles.numeric}>
                    {t('budgets.column.inflow')}
                  </th>
                  <th scope="col" className={listStyles.numeric}>
                    {t('budgets.column.outflow')}
                  </th>
                  <th scope="col" className={listStyles.numeric}>
                    {t('budgets.column.balance')}
                  </th>
                  <th scope="col">{t('budgets.column.status')}</th>
                  <th scope="col" aria-label={t('budgets.column.actions')} />
                </tr>
              </thead>
              <tbody>
                {budgets.content.map((budget) => (
                  <tr key={budget.id}>
                    <td>
                      <Link to={`/budgets/${budget.id}`} state={backState(location)}>
                        {budget.name}
                      </Link>
                    </td>
                    <td>{t(PERIOD_LABELS[budget.period])}</td>
                    <td className={listStyles.numeric}>{formatAmount(budget.totalInflow, base)}</td>
                    <td className={listStyles.numeric}>{formatAmount(budget.totalOutflow, base)}</td>
                    <td className={listStyles.numeric}>{formatAmount(budget.balance, base)}</td>
                    <td>
                      {budget.active ? (
                        <Badge tone="success">{t('budgets.open')}</Badge>
                      ) : (
                        <Badge tone="neutral">{t('budgets.closed')}</Badge>
                      )}
                    </td>
                    <td>
                      {/* No back state: the edit page goes back (and saves) to the budget's page. */}
                      <Link
                        to={`/budgets/${budget.id}/edit`}
                        className={page.linkButton}
                        aria-label={t('budgets.editBudget', { name: budget.name })}
                      >
                        <Icon name="edit" size={18} />
                        {t('budgets.edit')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <EmptyState text={filtered ? t('budgets.empty.filtered') : t('budgets.empty.none')} />
      )}
      <Pagination page={budgets.page} />
    </>
  )
}
