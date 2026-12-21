import type { RouteObject } from 'react-router'
import { callbackLoader, requireLogin } from './auth/authRoutes.ts'
import { BaseCurrencyPage } from './configuration/BaseCurrencyPage.tsx'
import { requireBaseCurrency } from './configuration/requireBaseCurrency.ts'
import { welcomeAction, welcomeLoader } from './configuration/welcomeRoute.ts'
import { AppLayout } from './layout/AppLayout.tsx'
import { ErrorPage } from './layout/ErrorPage.tsx'
import { NotFoundPage } from './layout/NotFoundPage.tsx'
import { SectionPlaceholderPage } from './layout/SectionPlaceholderPage.tsx'
import { t } from './i18n/t.ts'
import { StylePreviewPage } from './layout/StylePreviewPage.tsx'

const loading = <p>{t('app.loading')}</p>

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    path: '/callback',
    loader: callbackLoader,
    hydrateFallbackElement: loading,
    errorElement: <ErrorPage text={t('error.loginFailed')} />,
  },
  {
    // Every page below needs a logged-in user.
    middleware: [requireLogin],
    element: <AppLayout />,
    hydrateFallbackElement: loading,
    errorElement: <ErrorPage />,
    children: [
      // The last step of signup: choosing the base currency.
      { path: 'welcome', loader: welcomeLoader, action: welcomeAction, element: <BaseCurrencyPage /> },
      {
        // Every page below needs the base currency.
        middleware: [requireBaseCurrency],
        children: [
          // TEMPORARY: the style preview until the *Accounts list* feature takes "/" (see FEATURES.md).
          { index: true, element: <StylePreviewPage /> },
          // TEMPORARY: each section's own feature replaces its placeholder (see FEATURES.md).
          { path: 'accounts', element: <SectionPlaceholderPage title={t('nav.accounts')} /> },
          { path: 'transactions', element: <SectionPlaceholderPage title={t('nav.transactions')} /> },
          { path: 'categories', element: <SectionPlaceholderPage title={t('nav.categories')} /> },
          { path: 'settings', element: <SectionPlaceholderPage title={t('nav.settings')} /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
