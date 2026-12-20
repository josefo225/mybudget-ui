import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import './config.ts'
import './index.css'
import { applySavedTheme } from './layout/theme.ts'
import { routes } from './routes.tsx'

// Created once, outside the React tree (React Router: data routers never live in React state).
const router = createBrowserRouter(routes)

// Before the first render, so the page never flashes in the wrong theme.
applySavedTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
