import { Link, useLocation } from 'react-router'
import { backToFrom } from './backTo.ts'
import styles from './BackLink.module.css'
import { Icon } from './Icon.tsx'
import page from './Page.module.css'

type BackLinkProps = {
  /** Where to go when the page wasn't opened from a list (a bookmark, a pasted link). */
  to: string
  label: string
}

/**
 * "← Back to …", above the heading of every page below a list. Returns to the list as it was
 * (filters, sorting, page), as the list passed it in the link's state (see backState).
 */
export function BackLink({ to, label }: BackLinkProps) {
  const location = useLocation()
  return (
    <p className={styles.back}>
      <Link to={backToFrom(location.state) ?? to} className={page.linkButton}>
        <Icon name="back" size={20} />
        {label}
      </Link>
    </p>
  )
}
