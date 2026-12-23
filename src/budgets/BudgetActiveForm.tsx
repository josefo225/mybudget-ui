import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import type { budgetEditAction } from './budgetEditRoute.ts'
import type { Budget } from './types.ts'

type BudgetActiveFormProps = {
  budget: Budget
}

/** Close (asks first) or reopen the budget: budgets are closed, never deleted. */
export function BudgetActiveForm({ budget }: BudgetActiveFormProps) {
  const fetcher = useFetcher<typeof budgetEditAction>({ key: `budget-active-${budget.id}` })
  const busy = fetcher.state !== 'idle'
  const result = fetcher.data

  return (
    <section aria-labelledby="budget-status" className={`${page.card} ${page.dangerZone}`}>
      <h2 id="budget-status">
        <Icon name="power" />
        {t('budget.statusTitle')}
      </h2>
      {budget.active ? (
        <ConfirmButton
          label={t('budget.close')}
          icon="power"
          title={t('budget.close.title', { name: budget.name })}
          message={t('budget.close.text')}
          confirmLabel={t('budget.close')}
          disabled={busy}
          onConfirm={() =>
            fetcher.submit(
              { intent: 'setActive', active: 'false', version: String(budget.version) },
              { method: 'post' },
            )
          }
        />
      ) : (
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="setActive" />
          <input type="hidden" name="active" value="true" />
          <input type="hidden" name="version" value={budget.version} />
          <button type="submit" disabled={busy}>
            <Icon name="power" />
            {t('budget.reopen')}
          </button>
        </fetcher.Form>
      )}
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={page.saved}>
          {budget.active ? t('budget.saved.open') : t('budget.saved.closed')}
        </output>
      )}
    </section>
  )
}
