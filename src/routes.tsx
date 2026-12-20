import type { RouteObject } from 'react-router'
import { HomePage } from './layout/HomePage.tsx'
import { NotFoundPage } from './layout/NotFoundPage.tsx'

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    // TEMPORARY: a placeholder home page until the *Login and logout* and *Layout and navigation*
    // features add the login, the layout and the real pages (see FEATURES.md).
    index: true,
    element: <HomePage />,
  },
  { path: '*', element: <NotFoundPage /> },
]
