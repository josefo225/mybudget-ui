import type { ReactNode } from 'react'
import styles from './Badge.module.css'

type BadgeProps = {
  /** The color family; the text always says what it means (color is never the only signal). */
  tone: 'success' | 'neutral' | 'warning' | 'info'
  children: ReactNode
}

/** A small labeled status: "Open", "Closed", "Pending", "Reconciled". */
export function Badge({ tone, children }: BadgeProps) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>
}
