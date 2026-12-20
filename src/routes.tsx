import type { RouteObject } from 'react-router'
import { NotFoundPage } from './layout/NotFoundPage.tsx'
import { StylePreviewPage } from './layout/StylePreviewPage.tsx'

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    // TEMPORARY: the style preview until the *Accounts list* feature takes "/" (see FEATURES.md).
    index: true,
    element: <StylePreviewPage />,
  },
  { path: '*', element: <NotFoundPage /> },
]
