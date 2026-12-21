import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPES } from './accountTypes.ts'
import type { Account } from './types.ts'

type AccountFieldsProps = {
  /** The API's field errors, by field name. */
  errors: Partial<Record<string, ApiFieldError>>
  /** The saved values when editing; none for a new account. */
  initial?: Pick<Account, 'name' | 'accountType' | 'bank'>
}

/** An account's name, type and bank (at most 120 characters each, as the API checks). */
export function AccountFields({ errors, initial }: AccountFieldsProps) {
  const ids = {
    name: useId(),
    nameError: useId(),
    type: useId(),
    typeError: useId(),
    bank: useId(),
    bankHint: useId(),
    bankError: useId(),
  }
  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.name}>{t('account.name')}</label>
        <input
          id={ids.name}
          name="name"
          autoComplete="off"
          required
          maxLength={120}
          defaultValue={initial?.name}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? ids.nameError : undefined}
        />
        <FieldError id={ids.nameError} error={errors.name} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.type}>{t('account.type')}</label>
        <select
          id={ids.type}
          name="accountType"
          required
          defaultValue={initial?.accountType ?? 'BANK'}
          aria-invalid={errors.accountType ? true : undefined}
          aria-describedby={errors.accountType ? ids.typeError : undefined}
        >
          {ACCOUNT_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(ACCOUNT_TYPE_LABELS[type])}
            </option>
          ))}
        </select>
        <FieldError id={ids.typeError} error={errors.accountType} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.bank}>{t('account.bank')}</label>
        <input
          id={ids.bank}
          name="bank"
          autoComplete="off"
          maxLength={120}
          defaultValue={initial?.bank ?? ''}
          aria-invalid={errors.bank ? true : undefined}
          aria-describedby={errors.bank ? `${ids.bankHint} ${ids.bankError}` : ids.bankHint}
        />
        <p id={ids.bankHint} className={page.hint}>
          {t('account.bankHint')}
        </p>
        <FieldError id={ids.bankError} error={errors.bank} />
      </div>
    </>
  )
}
