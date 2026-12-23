import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { backState } from '../components/backTo.ts'
import { EmptyState } from '../components/EmptyState.tsx'
import { Icon } from '../components/Icon.tsx'
import { activeFilter } from '../components/listParams.ts'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { formatDate, formatFlowAmount } from '../money/format.ts'
import { FREQUENCY_LABELS } from './frequency.ts'
import { RuleFilters } from './RuleFilters.tsx'
import type { rulesLoader } from './rulesLoader.ts'
import { RuleStatus } from './RuleStatus.tsx'

/** The recurring transaction rules, to manage them: filtered and paged by the URL. */
export function RulesPage() {
  const { rules, accounts } = useLoaderData<typeof rulesLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const title = t('recurringRules.title')
  const filtered =
    Boolean(searchParams.get('description') || searchParams.get('accountId')) ||
    activeFilter(searchParams) !== 'true'

  return (
    <>
      <title>{pageTitle(title, t('due.title'))}</title>
      <BackLink to="/recurring" label={t('recurringRules.back')} />
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
        <Link to="/recurring/rules/new" state={backState(location)} className={page.actionLink}>
          <Icon name="plus" />
          {t('recurringRules.new')}
        </Link>
      </div>
      {searchParams.has('created') && <output className={page.saved}>{t('recurring.createdMessage')}</output>}
      {searchParams.has('saved') && <output className={page.saved}>{t('recurring.savedMessage')}</output>}
      <RuleFilters key={searchParams.toString()} accounts={accounts} />
      {rules.content.length > 0 ? (
        <div className={listStyles.tableScroll}>
          <table aria-label={title}>
            <thead>
              <tr>
                <th scope="col">{t('recurring.description')}</th>
                <th scope="col">{t('transaction.account')}</th>
                <th scope="col">{t('transaction.category')}</th>
                <th scope="col">{t('recurring.frequency')}</th>
                <th scope="col" className={listStyles.numeric}>
                  {t('recurringRules.column.amount')}
                </th>
                <th scope="col">{t('recurring.nextDate')}</th>
                <th scope="col">{t('recurringRules.column.status')}</th>
              </tr>
            </thead>
            <tbody>
              {rules.content.map((rule) => (
                <tr key={rule.id}>
                  <td>
                    <Link to={`/recurring/rules/${rule.id}`} state={backState(location)}>
                      {rule.description}
                    </Link>
                  </td>
                  <td>{rule.account.name}</td>
                  <td>{rule.category?.name ?? '—'}</td>
                  <td>{t(FREQUENCY_LABELS[rule.frequency])}</td>
                  <td className={listStyles.numeric}>
                    {formatFlowAmount(rule.amount, rule.type, rule.account.currency)}
                  </td>
                  <td>{rule.nextDate ? formatDate(rule.nextDate) : '—'}</td>
                  <td>
                    <RuleStatus rule={rule} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState text={filtered ? t('recurringRules.empty.filtered') : t('recurringRules.empty.none')} />
      )}
      <Pagination page={rules.page} />
    </>
  )
}
