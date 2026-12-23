import { useRef, useState } from 'react'
import { Form, useActionData, useLoaderData, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { BudgetActiveForm } from './BudgetActiveForm.tsx'
import type { budgetEditAction, budgetEditLoader } from './budgetEditRoute.ts'
import { budgetBody } from './budgetForm.ts'
import { BudgetFields } from './BudgetFields.tsx'
import formStyles from './BudgetFields.module.css'

type LineValues = {
  categoryId: number | null
  type: string
  currencyCode: string
  amount: string
  exchangeRate?: string
}

/** The values compared to tell a change: name, period and each line's category, type, currency, amount and rate. */
function valuesKey(name: string, period: string, lines: LineValues[]) {
  return JSON.stringify([
    name,
    period,
    lines.map(({ categoryId, type, currencyCode, amount, exchangeRate }) => [
      categoryId,
      type,
      currencyCode,
      amount,
      exchangeRate ?? null,
    ]),
  ])
}

/**
 * Edits a budget: its name, period and lines (all sent: they replace the saved ones), with the
 * version it loaded; then back to the budget. Close / reopen last.
 */
export function BudgetEditPage() {
  const { budget, choices, base, currencies, amountDecimals } = useLoaderData<typeof budgetEditLoader>()
  const result = useActionData<typeof budgetEditAction>()
  const navigation = useNavigation()
  const formRef = useRef<HTMLFormElement>(null)
  // As the form sends them: no rate for a line in the base currency.
  const lines: LineValues[] = budget.categories.map(({ category, type, currency, amount, exchangeRate }) => ({
    categoryId: category.id,
    type,
    currencyCode: currency.code,
    amount,
    exchangeRate: currency.code === base.code ? undefined : exchangeRate,
  }))
  // The saved values as text, since a reload gives new objects.
  const savedValues = valuesKey(budget.name, budget.period, lines)
  const savedKey = `${budget.version}:${savedValues}`
  const [changedFrom, setChangedFrom] = useState<string | null>(null)
  const changed = changedFrom === savedKey
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const title = t('budget.edit.title', { name: budget.name })

  // Save is only useful once a value differs from the saved one.
  function checkChanged() {
    if (!formRef.current) {
      return
    }
    const body = budgetBody(new FormData(formRef.current))
    const differs = valuesKey(body.name, body.period, body.categories) !== savedValues
    setChangedFrom(differs ? savedKey : null)
  }

  return (
    <>
      <title>{pageTitle(title, t('budgets.title'))}</title>
      <BackLink to={`/budgets/${budget.id}`} label={t('budget.edit.back', { name: budget.name })} />
      <h1>
        {title}
        {!budget.active && ' '}
        {!budget.active && <span className={page.tag}>{t('budget.closedTag')}</span>}
      </h1>
      {/* A new version (closed or reopened here, or changed elsewhere) shows the values as they are now. */}
      <Form
        method="post"
        key={savedKey}
        ref={formRef}
        onChange={checkChanged}
        className={`${page.stackedForm} ${formStyles.form}`}
      >
        <input type="hidden" name="intent" value="edit" />
        <input type="hidden" name="version" value={budget.version} />
        <BudgetFields
          choices={choices}
          base={base}
          currencies={currencies}
          amountDecimals={amountDecimals}
          errors={errors}
          initial={{
            name: budget.name,
            period: budget.period,
            lines: budget.categories.map(
              ({ category, type, currency, amount, exchangeRate, baseAmount }) => ({
                categoryId: String(category.id),
                type,
                currencyCode: currency.code,
                amount,
                // A line in the base currency has no rate to show (the backend's is 1).
                exchangeRate: currency.code === base.code ? '' : exchangeRate,
                baseAmount: currency.code === base.code ? '' : baseAmount,
              }),
            ),
          }}
          onLinesChange={checkChanged}
        />
        <div>
          <button type="submit" disabled={!changed || navigation.state !== 'idle'}>
            <Icon name="save" />
            {t('budget.edit.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}

      {/* Last: closing is the risky action. */}
      <BudgetActiveForm budget={budget} />
    </>
  )
}
