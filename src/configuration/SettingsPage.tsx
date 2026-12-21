import { useLoaderData } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { currencyName } from '../currencies/currencyName.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { DecimalsSettingForm } from './DecimalsSettingForm.tsx'
import type { settingsLoader } from './settingsRoute.ts'

/**
 * The user's settings: the base currency (read only: the API can't change it yet) and the
 * decimals amounts and rates are shown with, each created the first time it is saved.
 */
export function SettingsPage() {
  const { settings, currencies } = useLoaderData<typeof settingsLoader>()
  const byName = (name: string) => settings.find((setting) => setting.name === name)
  const base = byName('baseCurrency')
  const baseCurrency = currencies.find(({ code }) => code === base?.value)
  const title = t('settings.title')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <h1>{title}</h1>

      <section aria-labelledby="settings-base" className={page.card}>
        <h2 id="settings-base">
          <Icon name="lock" />
          {t('settings.base.title')}
        </h2>
        <dl className={page.details}>
          <dt>{t('settings.base.currency')}</dt>
          <dd>
            {baseCurrency
              ? t('settings.base.value', { code: baseCurrency.code, name: currencyName(baseCurrency) })
              : (base?.value ?? '—')}
          </dd>
          {base?.description && (
            <>
              <dt>{t('settings.description')}</dt>
              <dd>{base.description}</dd>
            </>
          )}
        </dl>
        <p className={page.hint}>{t('settings.base.hint')}</p>
      </section>

      <DecimalsSettingForm
        name="amountDecimals"
        setting={byName('amountDecimals')}
        max={4}
        title="settings.amounts.title"
        label="settings.amounts.label"
        hint="settings.amounts.hint"
      />
      <DecimalsSettingForm
        name="rateDecimals"
        setting={byName('rateDecimals')}
        max={6}
        title="settings.rates.title"
        label="settings.rates.label"
        hint="settings.rates.hint"
      />
    </>
  )
}
