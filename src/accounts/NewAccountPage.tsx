import { useId } from 'react'
import { Form, useActionData, useLoaderData, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { currencyName } from '../currencies/currencyName.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { AccountFields } from './AccountFields.tsx'
import type { newAccountAction, newAccountLoader } from './newAccountRoute.ts'

/** Creates an account: name, type, bank and its currency (fixed from then on). */
export function NewAccountPage() {
  const { currencies } = useLoaderData<typeof newAccountLoader>()
  const result = useActionData<typeof newAccountAction>()
  const navigation = useNavigation()
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const ids = { currency: useId(), currencyHint: useId(), currencyError: useId() }
  const title = t('newAccount.title')

  return (
    <>
      <title>{pageTitle(title, t('accounts.title'))}</title>
      <BackLink to="/accounts" label={t('accounts.back')} />
      <h1>{title}</h1>
      <Form method="post" className={page.stackedForm}>
        <AccountFields errors={errors} />
        <div className={page.field}>
          <label htmlFor={ids.currency}>{t('account.currency')}</label>
          <select
            id={ids.currency}
            name="currencyCode"
            required
            defaultValue=""
            aria-invalid={errors.currencyCode ? true : undefined}
            aria-describedby={
              errors.currencyCode ? `${ids.currencyHint} ${ids.currencyError}` : ids.currencyHint
            }
          >
            <option value="" disabled>
              {t('newAccount.chooseCurrency')}
            </option>
            {currencies.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {t('currency.option', {
                  name: currencyName(currency),
                  code: currency.code,
                  symbol: currency.symbol,
                })}
              </option>
            ))}
          </select>
          <p id={ids.currencyHint} className={page.hint}>
            <Icon name="lock" /> {t('newAccount.currencyHint')}
          </p>
          <FieldError id={ids.currencyError} error={errors.currencyCode} />
        </div>
        <div>
          <button type="submit" disabled={navigation.state !== 'idle'}>
            <Icon name="plus" />
            {t('newAccount.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}
