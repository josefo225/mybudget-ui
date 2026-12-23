import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { backState } from '../components/backTo.ts'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { formatAmount } from '../money/format.ts'
import { BudgetProgressSection } from './BudgetProgressSection.tsx'
import type { budgetLoader } from './budgetRoute.ts'
import { PERIOD_LABELS } from './period.ts'

/** One budget as it stands: its details and its progress for a chosen period. Editing is its own page. */
export function BudgetPage() {
  const { budget, progress, base } = useLoaderData<typeof budgetLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()

  return (
    <>
      <title>{pageTitle(budget.name, t('budgets.title'))}</title>
      <BackLink to="/budgets" label={t('budgets.back')} />
      <div className={listStyles.titleRow}>
        <h1>
          {budget.name}
          {!budget.active && ' '}
          {!budget.active && <span className={page.tag}>{t('budget.closedTag')}</span>}
        </h1>
        <Link to={`/budgets/${budget.id}/edit`} state={backState(location)} className={page.actionLink}>
          <Icon name="edit" />
          {t('budget.edit')}
        </Link>
      </div>
      {/* After creating the budget (see newBudgetAction) or saving it (see budgetEditAction). */}
      {searchParams.has('created') && (
        <output className={page.saved}>{t('budget.createdMessage', { name: budget.name })}</output>
      )}
      {searchParams.has('saved') && <output className={page.saved}>{t('budget.savedMessage')}</output>}
      <dl className={page.details}>
        <dt>{t('budget.period')}</dt>
        <dd>{t(PERIOD_LABELS[budget.period])}</dd>
        <dt>{t('budget.totalInflow')}</dt>
        <dd>{formatAmount(budget.totalInflow, base)}</dd>
        <dt>{t('budget.totalOutflow')}</dt>
        <dd>{formatAmount(budget.totalOutflow, base)}</dd>
        <dt>{t('budget.balance')}</dt>
        <dd>{formatAmount(budget.balance, base)}</dd>
        <dt>{t('budget.status')}</dt>
        <dd>
          {budget.active ? (
            <Badge tone="success">{t('budgets.open')}</Badge>
          ) : (
            <Badge tone="neutral">{t('budgets.closed')}</Badge>
          )}
        </dd>
      </dl>

      <BudgetProgressSection progress={progress} base={base} />
    </>
  )
}
