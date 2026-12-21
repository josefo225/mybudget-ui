import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import type { accountAction } from './accountRoute.ts'
import type { Account } from './types.ts'

type AccountActiveFormProps = {
  account: Account
}

/** Close (asks first: its transactions become read-only) or reopen the account. */
export function AccountActiveForm({ account }: AccountActiveFormProps) {
  const fetcher = useFetcher<typeof accountAction>({ key: `account-active-${account.id}` })
  const busy = fetcher.state !== 'idle'
  const result = fetcher.data

  return (
    <section aria-labelledby="account-status" className={`${page.card} ${page.dangerZone}`}>
      <h2 id="account-status">
        <Icon name="power" />
        {t('account.statusTitle')}
      </h2>
      {account.active ? (
        <ConfirmButton
          label={t('account.close')}
          icon="power"
          title={t('account.close.title', { name: account.name })}
          message={t('account.close.text')}
          confirmLabel={t('account.close')}
          disabled={busy}
          onConfirm={() =>
            fetcher.submit(
              { intent: 'setActive', active: 'false', version: String(account.version) },
              { method: 'post' },
            )
          }
        />
      ) : (
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="setActive" />
          <input type="hidden" name="active" value="true" />
          <input type="hidden" name="version" value={account.version} />
          <button type="submit" disabled={busy}>
            <Icon name="power" />
            {t('account.reopen')}
          </button>
        </fetcher.Form>
      )}
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={page.saved}>
          {account.active ? t('account.saved.open') : t('account.saved.closed')}
        </output>
      )}
    </section>
  )
}
