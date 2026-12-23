import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import type { ruleAction } from './ruleRoute.ts'
import type { RecurringTransaction } from './types.ts'

type RuleActiveFormProps = {
  rule: RecurringTransaction
}

/** Close (asks first) or reopen the rule: the transactions already saved from it stay. */
export function RuleActiveForm({ rule }: RuleActiveFormProps) {
  const fetcher = useFetcher<typeof ruleAction>({ key: `rule-active-${rule.id}` })
  const busy = fetcher.state !== 'idle'
  const result = fetcher.data

  return (
    <section aria-labelledby="rule-status" className={`${page.card} ${page.dangerZone}`}>
      <h2 id="rule-status">
        <Icon name="power" />
        {t('recurring.statusTitle')}
      </h2>
      {rule.active ? (
        <ConfirmButton
          label={t('recurring.close')}
          icon="power"
          title={t('recurring.close.title', { name: rule.description })}
          message={t('recurring.close.text')}
          confirmLabel={t('recurring.close')}
          disabled={busy}
          onConfirm={() =>
            fetcher.submit(
              { intent: 'setActive', active: 'false', version: String(rule.version) },
              { method: 'post' },
            )
          }
        />
      ) : (
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="setActive" />
          <input type="hidden" name="active" value="true" />
          <input type="hidden" name="version" value={rule.version} />
          <button type="submit" disabled={busy}>
            <Icon name="power" />
            {t('recurring.reopen')}
          </button>
        </fetcher.Form>
      )}
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={page.saved}>
          {rule.active ? t('recurring.saved.open') : t('recurring.saved.closed')}
        </output>
      )}
    </section>
  )
}
