import { Form, useLocation, useSearchParams, useSubmit } from 'react-router'
import { includesPlanned } from '../accounts/accountsLoader.ts'
import { Badge } from '../components/Badge.tsx'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { formatAmount, formatDate } from '../money/format.ts'
import type { Flow } from '../money/types.ts'
import { FLOW_LABELS, STATUS_LABELS, STATUS_TONES } from './period.ts'
import styles from './BudgetProgressSection.module.css'
import type { BudgetCategoryProgress, BudgetFlowTotal, BudgetProgress, BudgetStatus } from './types.ts'

type BudgetProgressSectionProps = {
  progress: BudgetProgress
  base: Currency
}

/**
 * The budget checked for a period: the start date and "include planned" live in the URL. Money in
 * and money out are separate tables (each one only when the budget has such categories), with what
 * the backend calculated (planned, actual, remaining and the status), then the balance.
 */
export function BudgetProgressSection({ progress, base }: BudgetProgressSectionProps) {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const submit = useSubmit()
  const money = (amount: string) => formatAmount(amount, base)

  return (
    <section aria-labelledby="budget-progress" className={page.card}>
      <h2 id="budget-progress">
        <Icon name="calendar" />
        {t('budget.progress.title')}
      </h2>
      {/* Keeps the page's back link (its state); a new URL resets the fields to its values. */}
      <Form method="get" state={location.state} className={listStyles.filters} key={searchParams.toString()}>
        <label>
          {t('budget.progress.startDate')}
          <input type="date" name="startDate" required defaultValue={progress.startDate} />
        </label>
        <label className={listStyles.checkbox}>
          <input
            type="checkbox"
            name="includeProjected"
            value="true"
            defaultChecked={includesPlanned(searchParams)}
            onChange={(event) => submit(event.currentTarget.form, { state: location.state })}
          />
          {t('budget.progress.includePlanned')}
        </label>
        <button type="submit">
          <Icon name="search" />
          {t('budget.progress.show')}
        </button>
      </Form>
      <p className={page.hint}>
        {t('budget.progress.range', {
          start: formatDate(progress.startDate),
          end: formatDate(progress.endDate),
        })}{' '}
        {t('budget.progress.hint', { code: base.code })}
      </p>
      {progress.inflow && (
        <FlowTable type="INFLOW" total={progress.inflow} categories={progress.categories} base={base} />
      )}
      {progress.outflow && (
        <FlowTable type="OUTFLOW" total={progress.outflow} categories={progress.categories} base={base} />
      )}
      {progress.inflow && progress.outflow && (
        <dl className={page.details}>
          <dt>{t('budget.progress.balancePlanned')}</dt>
          <dd>{money(progress.balance.planned)}</dd>
          <dt>{t('budget.progress.balanceActual')}</dt>
          <dd>{money(progress.balance.actual)}</dd>
        </dl>
      )}
    </section>
  )
}

type FlowTableProps = {
  type: Flow
  total: BudgetFlowTotal
  /** All the budget's categories: the table shows those of its type. */
  categories: BudgetCategoryProgress[]
  base: Currency
}

/** The money in (or money out) categories with their progress and the backend's total for them. */
function FlowTable({ type, total, categories, base }: FlowTableProps) {
  const money = (amount: string) => formatAmount(amount, base)
  const title = t(FLOW_LABELS[type])
  return (
    <div className={listStyles.tableScroll}>
      <table aria-label={title}>
        <thead>
          <tr>
            <th scope="col">{title}</th>
            <th scope="col" className={listStyles.numeric}>
              {t('budget.progress.column.planned')}
            </th>
            <th scope="col" className={listStyles.numeric}>
              {t(type === 'INFLOW' ? 'budget.progress.column.received' : 'budget.progress.column.spent')}
            </th>
            <th scope="col" className={listStyles.numeric}>
              {t('budget.progress.column.remaining')}
            </th>
            <th scope="col">{t('budget.progress.column.status')}</th>
          </tr>
        </thead>
        <tbody>
          {categories
            .filter((line) => line.type === type)
            .map((line) => (
              <tr key={line.category.id}>
                <th scope="row">{line.fullName}</th>
                <td className={listStyles.numeric}>
                  {money(line.planned)}
                  {line.currency.code !== base.code && (
                    <span
                      className={styles.asPlanned}
                      title={t('budget.progress.asPlanned', { amount: asWritten(line) })}
                    >
                      {asWritten(line)}
                    </span>
                  )}
                </td>
                <td className={listStyles.numeric}>{money(line.actual)}</td>
                <td className={listStyles.numeric}>{money(line.remaining)}</td>
                <td>
                  <StatusBadge type={type} status={line.status} />
                </td>
              </tr>
            ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t('budget.progress.total')}</th>
            <td className={listStyles.numeric}>{money(total.planned)}</td>
            <td className={listStyles.numeric}>{money(total.actual)}</td>
            <td className={listStyles.numeric}>{money(total.remaining)}</td>
            <td>
              <StatusBadge type={type} status={total.status} />
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/** A line's plan as the user wrote it, in its own currency (with the code: USD and MXN share "$"). */
function asWritten(line: BudgetCategoryProgress): string {
  return formatAmount(line.amount, line.currency, { withCode: true })
}

function StatusBadge({ type, status }: { type: Flow; status: BudgetStatus }) {
  return <Badge tone={STATUS_TONES[type][status]}>{t(STATUS_LABELS[type][status])}</Badge>
}
