import type { RouteObject } from 'react-router'
import { callbackLoader, requireLogin } from './auth/authRoutes.ts'
import { AppLayout } from './layout/AppLayout.tsx'
import { ErrorPage } from './layout/ErrorPage.tsx'
import { NotFoundPage } from './layout/NotFoundPage.tsx'
import { StylePreviewPage } from './layout/StylePreviewPage.tsx'

// TEMPORARY: plain English until the *API module and errors* feature adds the translations (t).
const loading = <p>Loading…</p>

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    path: '/callback',
    loader: callbackLoader,
    hydrateFallbackElement: loading,
    errorElement: <ErrorPage text="The login could not be completed. Try again." />,
  },
  {
    // Every page below needs a logged-in user.
    middleware: [requireLogin],
    element: <AppLayout />,
    hydrateFallbackElement: loading,
    errorElement: <ErrorPage />,
    children: [
      // TEMPORARY: the style preview until the *Accounts list* feature takes "/" (see FEATURES.md).
      { index: true, element: <StylePreviewPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
