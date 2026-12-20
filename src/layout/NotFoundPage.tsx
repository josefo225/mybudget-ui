import { Link } from 'react-router'
import { t } from '../i18n/t.ts'
import { pageTitle } from './pageTitle.ts'

/** Any address without a page, shown inside the layout (the header stays). */
export function NotFoundPage() {
  return (
    <>
      <title>{pageTitle(t('error.notFound.title'))}</title>
      <h1>{t('error.notFound.title')}</h1>
      <p>{t('error.notFound.text')}</p>
      <Link to="/">{t('error.home')}</Link>
    </>
  )
}
