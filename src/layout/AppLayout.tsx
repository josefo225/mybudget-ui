import { Link, NavLink, Outlet, useLocation, useNavigation } from 'react-router'
import { LoggedOutPage } from '../auth/LoggedOutPage.tsx'
import { LogoutButton } from '../auth/LogoutButton.tsx'
import { NoAccessPage } from '../auth/NoAccessPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { WELCOME_PATH } from '../configuration/requireBaseCurrency.ts'
import { hasUserRole } from '../auth/userManager.ts'
import { Icon, type IconName } from '../components/Icon.tsx'
import { t, type MessageKey } from '../i18n/t.ts'
import styles from './AppLayout.module.css'
import { ThemeToggle } from './ThemeToggle.tsx'

/** The app's sections, in the navigation's order. */
const SECTIONS: { to: string; icon: IconName; label: MessageKey }[] = [
  { to: '/', icon: 'home', label: 'nav.home' },
  { to: '/accounts', icon: 'accounts', label: 'nav.accounts' },
  { to: '/transactions', icon: 'transactions', label: 'nav.transactions' },
  { to: '/recurring', icon: 'repeat', label: 'nav.recurring' },
  { to: '/categories', icon: 'categories', label: 'nav.categories' },
  { to: '/budgets', icon: 'budget', label: 'nav.budgets' },
  { to: '/reports/expenses', icon: 'report', label: 'nav.reports' },
  { to: '/settings', icon: 'settings', label: 'nav.settings' },
]

/** The frame of every page that needs a logged-in user: header, navigation and <main>. */
export function AppLayout() {
  const user = useAuthUser()
  const navigation = useNavigation()
  const location = useLocation()

  if (!user) {
    return <LoggedOutPage />
  }
  const email = user.profile.email ?? user.profile.sub
  if (!hasUserRole(user)) {
    return <NoAccessPage email={email} />
  }

  return (
    <>
      <a href="#main" className={styles.skipLink}>
        {t('nav.skip')}
      </a>
      <header className={styles.header}>
        <Link to="/" className={styles.appName}>
          <Icon name="wallet" size={24} />
          {t('app.name')}
        </Link>
        {/* Not while choosing the base currency: every section would send the user back there. */}
        {location.pathname !== WELCOME_PATH && (
          <nav aria-label={t('nav.label')} className={styles.nav}>
            {SECTIONS.map((section) => (
              // Home is current only on itself, not on every page below "/".
              <NavLink key={section.to} to={section.to} end={section.to === '/'} className={navLinkClass}>
                <Icon name={section.icon} />
                {t(section.label)}
              </NavLink>
            ))}
          </nav>
        )}
        <div className={styles.account}>
          <ThemeToggle />
          <span className={styles.user}>{user.profile.name ?? email}</span>
          <LogoutButton />
        </div>
      </header>
      {/* Announced by screen readers; the current page stays visible while the next one loads. */}
      <output className={styles.loading}>{navigation.state === 'loading' ? t('app.loading') : ''}</output>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  )
}

function navLinkClass({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.navLink} ${styles.active}` : styles.navLink
}
