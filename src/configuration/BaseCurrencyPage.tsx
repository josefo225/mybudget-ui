import { Form, useActionData, useLoaderData, useNavigation } from 'react-router'
import type { ActionResult } from '../api/runAction.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { currencyName } from '../currencies/currencyName.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { Setting } from './types.ts'
import type { welcomeLoader } from './welcomeRoute.ts'

/** The last step of signup: the user chooses their base currency, once. */
export function BaseCurrencyPage() {
  const { currencies } = useLoaderData<typeof welcomeLoader>()
  const result = useActionData<ActionResult<Setting>>()
  const navigation = useNavigation()
  const error = result?.status === 'error' ? result.error : undefined
  const fieldError = error?.fieldErrors.value

  return (
    <>
      <title>{pageTitle(t('welcome.title'))}</title>
      <h1>{t('welcome.title')}</h1>
      <p>{t('welcome.text')}</p>
      {error && <ErrorMessage error={error} />}
      <Form method="post" className={page.stackedForm}>
        <div className={page.field}>
          <label htmlFor="base-currency">{t('welcome.currency')}</label>
          <select
            id="base-currency"
            name="value"
            required
            defaultValue=""
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? 'value-error' : 'value-hint'}
          >
            <option value="" disabled>
              {t('welcome.choose')}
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
          <span id="value-hint" className={page.hint}>
            <Icon name="lock" /> {t('welcome.warning')}
          </span>
          <FieldError id="value-error" error={fieldError} />
        </div>
        <div>
          <button type="submit" disabled={navigation.state === 'submitting'}>
            <Icon name="save" />
            {navigation.state === 'submitting' ? t('welcome.saving') : t('welcome.submit')}
          </button>
        </div>
      </Form>
    </>
  )
}
