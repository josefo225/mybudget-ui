import { useState, type FormEvent } from 'react'
import { Form, useActionData, useLoaderData, useLocation, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { backToFrom } from '../components/backTo.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { formatDate } from '../money/format.ts'
import { RecurringFields } from './RecurringFields.tsx'
import { ruleFields, ruleKey, savedRuleKey } from './recurringForm.ts'
import { RuleActiveForm } from './RuleActiveForm.tsx'
import type { ruleAction, ruleLoader } from './ruleRoute.ts'
import { RuleStatus } from './RuleStatus.tsx'

/** Edits a recurring transaction rule (not its account), with the version it loaded; close / reopen last. */
export function RulePage() {
  const { rule, categories } = useLoaderData<typeof ruleLoader>()
  const result = useActionData<typeof ruleAction>()
  const navigation = useNavigation()
  const location = useLocation()
  // The saved values as text, since a reload gives new objects.
  const savedValues = savedRuleKey(rule)
  const savedKey = `${rule.version}:${savedValues}`
  const [changedFrom, setChangedFrom] = useState<string | null>(null)
  const changed = changedFrom === savedKey
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const title = t('recurringRule.title', { name: rule.description })

  // Save is only useful once a value differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const differs = ruleKey(ruleFields(new FormData(event.currentTarget))) !== savedValues
    setChangedFrom(differs ? savedKey : null)
  }

  return (
    <>
      <title>{pageTitle(title, t('recurringRules.title'))}</title>
      <BackLink to="/recurring/rules" label={t('recurringRules.backToList')} />
      <h1>
        {title}
        {!rule.active && ' '}
        {!rule.active && <span className={page.tag}>{t('recurring.closedTag')}</span>}
      </h1>
      <dl className={page.details}>
        <dt>{t('transaction.account')}</dt>
        <dd>
          {t('newTransaction.accountOption', { name: rule.account.name, code: rule.account.currency.code })}
        </dd>
        <dt>{t('recurring.nextDate')}</dt>
        <dd>{rule.nextDate ? formatDate(rule.nextDate) : t('recurring.noNextDate')}</dd>
        <dt>{t('recurringRules.column.status')}</dt>
        <dd>
          <RuleStatus rule={rule} />
        </dd>
      </dl>
      {/* A new version (closed or reopened here, or changed elsewhere) shows the values as they are now. */}
      <Form method="post" key={savedKey} onChange={handleChange} className={page.stackedForm}>
        <input type="hidden" name="intent" value="edit" />
        <input type="hidden" name="version" value={rule.version} />
        <input type="hidden" name="returnTo" value={backToFrom(location.state) ?? '/recurring/rules'} />
        <RecurringFields
          errors={errors}
          initial={rule}
          currencyCode={rule.account.currency.code}
          categories={categories}
        />
        <div>
          <button type="submit" disabled={!changed || navigation.state !== 'idle'}>
            <Icon name="save" />
            {t('recurringRule.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}

      {/* Last: closing is the risky action. */}
      <RuleActiveForm rule={rule} />
    </>
  )
}
