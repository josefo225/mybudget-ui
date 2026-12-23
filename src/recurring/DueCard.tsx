import { useState } from 'react'
import { Form, Link, useLocation, useNavigation, useSubmit } from 'react-router'
import { backState } from '../components/backTo.ts'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { AmountFields } from '../money/AmountFields.tsx'
import { formatDate, formatFlowAmount } from '../money/format.ts'
import type { DueResult } from './dueRoute.ts'
import { FREQUENCY_LABELS } from './frequency.ts'
import styles from './DueCard.module.css'
import type { RecurringTransaction } from './types.ts'

/** Errors that mean the rule needs editing (another category) or closing before it can be saved. */
const NEEDS_EDIT = new Set(['account.inactive', 'category.inactive'])

type DueCardProps = {
  /** A due rule: open, with a next date. */
  rule: RecurringTransaction & { nextDate: string }
  /** The base currency, when the rule's account is in another one (the rate is asked); else null. */
  rateTo: string | null
  baseDecimals: number
  /** The page's last result, when it was for this rule's current date and failed. */
  error: Extract<DueResult, { status: 'error' }> | null
}

/**
 * A rule whose date has come: save it as a planned transaction (this time's amount may differ;
 * empty uses the rule's) or skip that date. Keyed by the rule's version by the page: after a
 * save or skip the form starts again, with a new idempotency key for the new action.
 */
export function DueCard({ rule, rateTo, baseDecimals, error }: DueCardProps) {
  const navigation = useNavigation()
  const location = useLocation()
  const submit = useSubmit()
  // One key for this user action, sent on every retry of it (CLAUDE.md, API calls: idempotency).
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  const busy = navigation.state !== 'idle'
  const amount = formatFlowAmount(rule.amount, rule.type, rule.account.currency)
  const headingId = `due-${rule.id}`

  return (
    <section aria-labelledby={headingId} className={page.card}>
      <h2 id={headingId}>
        <Icon name="repeat" />
        {rule.description}
      </h2>
      <p className={styles.summary}>
        <span className={styles.date}>{t('due.date', { date: formatDate(rule.nextDate) })}</span>
        <span>{amount}</span>
        <span>
          {[rule.account.name, rule.category?.name, t(FREQUENCY_LABELS[rule.frequency])]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </p>
      <Form
        method="post"
        className={page.stackedForm}
        aria-label={t('due.saveForm', { name: rule.description })}
      >
        <input type="hidden" name="intent" value="save" />
        <input type="hidden" name="ruleId" value={rule.id} />
        <input type="hidden" name="version" value={rule.version} />
        <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
        <AmountFields
          errors={error?.error.fieldErrors ?? {}}
          currencyCode={rule.account.currency.code}
          rateTo={rateTo}
          baseDecimals={baseDecimals}
          optionalAmountHint={t('due.amountHint', { amount })}
        />
        <div className={styles.actions}>
          <button type="submit" disabled={busy}>
            <Icon name="save" />
            {t('due.save')}
          </button>
          <ConfirmButton
            label={t('due.skip')}
            icon="forward"
            title={t('due.skip.title', { name: rule.description, date: formatDate(rule.nextDate) })}
            message={t('due.skip.text')}
            confirmLabel={t('due.skip')}
            disabled={busy}
            onConfirm={() =>
              submit(
                {
                  intent: 'skip',
                  ruleId: String(rule.id),
                  version: String(rule.version),
                  description: rule.description,
                  date: rule.nextDate,
                },
                { method: 'post' },
              )
            }
          />
          <Link to={`/recurring/rules/${rule.id}`} state={backState(location)} className={page.linkButton}>
            <Icon name="edit" size={18} />
            {t('due.editRule')}
          </Link>
        </div>
      </Form>
      {error && <ErrorMessage error={error.error} />}
      {error && NEEDS_EDIT.has(error.error.code) && <p className={page.hint}>{t('due.needsEdit')}</p>}
    </section>
  )
}
