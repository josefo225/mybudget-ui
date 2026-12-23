import { useId, useState } from 'react'
import { Form, useActionData, useLoaderData, useLocation, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { backToFrom } from '../components/backTo.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { newRuleAction, newRuleLoader } from './newRuleRoute.ts'
import { RecurringFields } from './RecurringFields.tsx'

/** Creates a recurring transaction rule in an open account. */
export function NewRulePage() {
  const { accounts, categories, today } = useLoaderData<typeof newRuleLoader>()
  const result = useActionData<typeof newRuleAction>()
  const navigation = useNavigation()
  const location = useLocation()
  // The chosen account decides the amount's currency.
  const [chosenId, setChosenId] = useState('')
  const chosen = accounts.find(({ id }) => String(id) === chosenId)
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const ids = { account: useId(), accountError: useId() }
  const title = t('newRule.title')

  return (
    <>
      <title>{pageTitle(title, t('recurringRules.title'))}</title>
      <BackLink to="/recurring/rules" label={t('recurringRules.backToList')} />
      <h1>{title}</h1>
      <Form method="post" className={page.stackedForm}>
        <input type="hidden" name="returnTo" value={backToFrom(location.state) ?? '/recurring/rules'} />
        <div className={page.field}>
          <label htmlFor={ids.account}>{t('transaction.account')}</label>
          <select
            id={ids.account}
            name="accountId"
            required
            value={chosenId}
            onChange={(event) => setChosenId(event.currentTarget.value)}
            aria-invalid={errors.accountId ? true : undefined}
            aria-describedby={errors.accountId ? ids.accountError : undefined}
          >
            <option value="" disabled>
              {t('newTransaction.chooseAccount')}
            </option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {t('newTransaction.accountOption', { name: account.name, code: account.currency.code })}
              </option>
            ))}
          </select>
          <FieldError id={ids.accountError} error={errors.accountId} />
        </div>
        <RecurringFields
          errors={errors}
          currencyCode={chosen?.currency.code ?? '—'}
          categories={categories}
          initialStart={today}
        />
        <div>
          <button type="submit" disabled={navigation.state !== 'idle'}>
            <Icon name="plus" />
            {t('newRule.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}
