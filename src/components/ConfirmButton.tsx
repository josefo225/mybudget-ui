import { useId, useRef } from 'react'
import { t } from '../i18n/t.ts'
import styles from './ConfirmButton.module.css'
import page from './Page.module.css'
import { Icon, type IconName } from './Icon.tsx'

type ConfirmButtonProps = {
  /** The button's text, e.g. "Close the account". */
  label: string
  /** The dialog's heading, e.g. "Close Savings?". */
  title: string
  /** What happens, e.g. "Its transactions become read-only until it is reopened." */
  message: string
  /** The confirming button's text, e.g. "Close the account". */
  confirmLabel: string
  /** Called after the user confirms; the page submits its action here. */
  onConfirm: () => void
  disabled?: boolean
  /** A decorative icon before the label (the text still says what it does). */
  icon?: IconName
}

/**
 * A button for a destructive action: it asks first in a native modal <dialog> (focus moved to
 * it and back, Escape cancels). Nothing happens until the user confirms.
 */
export function ConfirmButton({
  label,
  title,
  message,
  confirmLabel,
  onConfirm,
  disabled,
  icon,
}: ConfirmButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  function handleConfirm() {
    dialogRef.current?.close()
    onConfirm()
  }

  return (
    <>
      <button
        type="button"
        className={page.dangerButton}
        disabled={disabled}
        onClick={() => dialogRef.current?.showModal()}
      >
        {icon && <Icon name={icon} />}
        {label}
      </button>
      <dialog ref={dialogRef} aria-labelledby={titleId} className={styles.dialog}>
        <h2 id={titleId}>
          <Icon name="alert" />
          {title}
        </h2>
        <p>{message}</p>
        <div className={styles.actions}>
          <button type="button" onClick={() => dialogRef.current?.close()}>
            {t('dialog.cancel')}
          </button>
          <button type="button" className={page.dangerButton} onClick={handleConfirm}>
            {icon && <Icon name={icon} />}
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  )
}
