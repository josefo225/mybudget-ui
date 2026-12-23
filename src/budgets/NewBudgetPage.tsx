import { Form, useActionData, useLoaderData, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { newLine } from './budgetForm.ts'
import { BudgetFields } from './BudgetFields.tsx'
import formStyles from './BudgetFields.module.css'
import type { newBudgetAction, newBudgetLoader } from './newBudgetRoute.ts'

/** A new budget starts monthly, with one empty category line. */
/** Creates a budget: a name, a period and a planned amount per category, each in its own currency. */
export function NewBudgetPage() {
  const { choices, base, currencies, amountDecimals } = useLoaderData<typeof newBudgetLoader>()
  const result = useActionData<typeof newBudgetAction>()
  const navigation = useNavigation()
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const title = t('newBudget.title')

  return (
    <>
      <title>{pageTitle(title, t('budgets.title'))}</title>
      <BackLink to="/budgets" label={t('budgets.back')} />
      <h1>{title}</h1>
      <Form method="post" className={`${page.stackedForm} ${formStyles.form}`}>
        <BudgetFields
          choices={choices}
          base={base}
          currencies={currencies}
          amountDecimals={amountDecimals}
          errors={errors}
          initial={{ name: '', period: 'MONTHLY', lines: [newLine(base)] }}
        />
        <div>
          <button type="submit" disabled={navigation.state !== 'idle'}>
            <Icon name="plus" />
            {t('newBudget.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}
