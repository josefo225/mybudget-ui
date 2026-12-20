import { Outlet } from 'react-router'
import { LoggedOutPage } from '../auth/LoggedOutPage.tsx'
import { LogoutButton } from '../auth/LogoutButton.tsx'
import { NoAccessPage } from '../auth/NoAccessPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { hasUserRole } from '../auth/userManager.ts'
import { Icon } from '../components/Icon.tsx'
import styles from './AppLayout.module.css'
import { t } from '../i18n/t.ts'
import { ThemeToggle } from './ThemeToggle.tsx'

/**
 * The frame of every page that needs a logged-in user: header and <main>. The *Layout and
 * navigation* feature adds the navigation, the skip link and the loading line.
 */
export function AppLayout() {
  const user = useAuthUser()

  if (!user) {
    return <LoggedOutPage />
  }
  const email = user.profile.email ?? user.profile.sub
  if (!hasUserRole(user)) {
    return <NoAccessPage email={email} />
  }

  return (
    <>
      <header className={styles.header}>
        <span className={styles.appName}>
          <Icon name="wallet" size={24} />
          {t('app.name')}
        </span>
        <div className={styles.account}>
          <ThemeToggle />
          <span className={styles.user}>{user.profile.name ?? email}</span>
          <LogoutButton />
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
    </>
  )
}
