import { Form, useActionData, useLoaderData, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { BudgetLine } from './BudgetCategoryFields.tsx'
import { BudgetFields } from './BudgetFields.tsx'
import type { newBudgetAction, newBudgetLoader } from './newBudgetRoute.ts'

/** A new budget starts monthly, with one empty category line. */
const NEW_BUDGET: { name: string; period: string; lines: BudgetLine[] } = {
  name: '',
  period: 'MONTHLY',
  lines: [{ categoryId: '', type: 'OUTFLOW', amount: '' }],
}

/** Creates a budget: a name, a period and a planned amount per category. */
export function NewBudgetPage() {
  const { choices, base } = useLoaderData<typeof newBudgetLoader>()
  const result = useActionData<typeof newBudgetAction>()
  const navigation = useNavigation()
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const title = t('newBudget.title')

  return (
    <>
      <title>{pageTitle(title, t('budgets.title'))}</title>
      <BackLink to="/budgets" label={t('budgets.back')} />
      <h1>{title}</h1>
      <Form method="post" className={page.stackedForm}>
        <BudgetFields choices={choices} base={base} errors={errors} initial={NEW_BUDGET} />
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
