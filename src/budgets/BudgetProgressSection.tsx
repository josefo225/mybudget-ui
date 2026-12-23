import { Form, useLocation, useSearchParams, useSubmit } from 'react-router'
import { includesPlanned } from '../accounts/accountsLoader.ts'
import { Badge } from '../components/Badge.tsx'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { formatAmount, formatDate } from '../money/format.ts'
import { STATUS_LABELS, STATUS_TONES } from './period.ts'
import type { BudgetProgress, BudgetStatus } from './types.ts'

type BudgetProgressSectionProps = {
  progress: BudgetProgress
  base: Currency
}

/**
 * The budget checked for a period: the start date and "include planned" live in the URL, and
 * each category shows what the backend calculated (planned, spent, remaining and its status).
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
      <div className={listStyles.tableScroll}>
        <table aria-label={t('budget.progress.title')}>
          <thead>
            <tr>
              <th scope="col">{t('budget.progress.column.category')}</th>
              <th scope="col" className={listStyles.numeric}>
                {t('budget.progress.column.planned')}
              </th>
              <th scope="col" className={listStyles.numeric}>
                {t('budget.progress.column.spent')}
              </th>
              <th scope="col" className={listStyles.numeric}>
                {t('budget.progress.column.remaining')}
              </th>
              <th scope="col">{t('budget.progress.column.status')}</th>
            </tr>
          </thead>
          <tbody>
            {progress.categories.map((line) => (
              <tr key={line.category.id}>
                <th scope="row">{line.category.name}</th>
                <td className={listStyles.numeric}>{money(line.planned)}</td>
                <td className={listStyles.numeric}>{money(line.spent)}</td>
                <td className={listStyles.numeric}>{money(line.remaining)}</td>
                <td>
                  <StatusBadge status={line.status} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t('budget.progress.total')}</th>
              <td className={listStyles.numeric}>{money(progress.planned)}</td>
              <td className={listStyles.numeric}>{money(progress.spent)}</td>
              <td className={listStyles.numeric}>{money(progress.remaining)}</td>
              <td>
                <StatusBadge status={progress.status} />
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}

function StatusBadge({ status }: { status: BudgetStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{t(STATUS_LABELS[status])}</Badge>
}
