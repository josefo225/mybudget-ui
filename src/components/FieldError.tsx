import type { ApiFieldError } from '../api/ApiError.ts'
import { translateFieldError } from '../i18n/errors.ts'
import styles from './FieldError.module.css'

type FieldErrorProps = {
  /** Referenced by the input's `aria-describedby`, so screen readers read the error with it. */
  id: string
  error: ApiFieldError | undefined
}

/** The API's error for one field, shown next to its input (nothing when the field is valid). */
export function FieldError({ id, error }: FieldErrorProps) {
  if (!error) {
    return null
  }
  return (
    <p id={id} className={styles.fieldError}>
      {translateFieldError(error)}
    </p>
  )
}
