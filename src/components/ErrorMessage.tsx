import type { ApiError } from '../api/ApiError.ts'
import { translateError } from '../i18n/errors.ts'
import { t } from '../i18n/t.ts'
import styles from './ErrorMessage.module.css'
import { Icon } from './Icon.tsx'

type ErrorMessageProps = {
  error: ApiError
}

/** An API error for the admin: the translated message and the request id for support. */
export function ErrorMessage({ error }: ErrorMessageProps) {
  return (
    <div role="alert" className={styles.error}>
      <span className={styles.icon}>
        <Icon name="alert" size={20} />
      </span>
      <div>
        <p>{translateError(error)}</p>
        <p className={styles.requestId}>{t('error.id', { id: error.requestId })}</p>
      </div>
    </div>
  )
}
