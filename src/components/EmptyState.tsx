import styles from './ListPage.module.css'

type EmptyStateProps = {
  /** Why the list is empty ("No accounts match these filters."). */
  text: string
}

/** Shown in place of a list's table when it has nothing to show. */
export function EmptyState({ text }: EmptyStateProps) {
  return <p className={styles.empty}>{text}</p>
}
