import { Form, Link, useActionData, useLoaderData, useSearchParams } from 'react-router'
import { EmptyState } from '../components/EmptyState.tsx'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { formatDate } from '../money/format.ts'
import { DueCard } from './DueCard.tsx'
import type { dueAction, dueLoader } from './dueRoute.ts'

/**
 * The reminder: the recurring transactions whose date has come (up to a day the user picks, to
 * plan ahead), each to save as planned or skip. Nothing is created automatically.
 */
export function DuePage() {
  const { rules, until, baseCurrency, amountDecimals } = useLoaderData<typeof dueLoader>()
  const result = useActionData<typeof dueAction>()
  const [searchParams] = useSearchParams()
  const title = t('due.title')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
        <Link to="/recurring/rules" className={page.linkButton}>
          <Icon name="settings" size={18} />
          {t('due.manage')}
        </Link>
      </div>
      <search aria-label={t('due.filters')}>
        {/* A new URL resets the date to its value. */}
        <Form method="get" className={listStyles.filters} key={searchParams.toString()}>
          <label>
            {t('due.until')}
            <input type="date" name="until" required defaultValue={until} />
          </label>
          <button type="submit">
            <Icon name="search" />
            {t('due.show')}
          </button>
        </Form>
      </search>
      {result?.status === 'saved' && result.intent === 'save' && (
        <output className={page.saved}>
          {t('due.savedMessage', {
            name: result.transaction.description,
            date: formatDate(result.transaction.date),
          })}{' '}
          <Link to={`/transactions/${result.transaction.id}`}>{t('due.seeTransaction')}</Link>
        </output>
      )}
      {result?.status === 'saved' && result.intent === 'skip' && (
        <output className={page.saved}>
          {t('due.skippedMessage', { name: result.description, date: formatDate(result.date) })}
        </output>
      )}
      {rules.content.length > 0 ? (
        rules.content.map(
          (rule) =>
            rule.nextDate && (
              // A new version (saved, skipped or edited) starts the card again, with a new key.
              <DueCard
                key={`${rule.id}:${rule.version}`}
                rule={{ ...rule, nextDate: rule.nextDate }}
                rateTo={rule.account.currency.code !== baseCurrency ? baseCurrency : null}
                baseDecimals={amountDecimals}
                error={result?.status === 'error' && result.ruleId === rule.id ? result : null}
              />
            ),
        )
      ) : (
        <EmptyState text={t('due.empty', { date: formatDate(until) })} />
      )}
      <Pagination page={rules.page} />
    </>
  )
}
