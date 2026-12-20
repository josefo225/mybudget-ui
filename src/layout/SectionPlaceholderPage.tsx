import { t } from '../i18n/t.ts'
import { pageTitle } from './pageTitle.ts'

type SectionPlaceholderPageProps = {
  title: string
}

/**
 * TEMPORARY: a section of the navigation whose page isn't built yet. Each section's own feature
 * (Accounts list, Transactions list, Categories, Settings) replaces it in routes.tsx.
 */
export function SectionPlaceholderPage({ title }: SectionPlaceholderPageProps) {
  return (
    <>
      <title>{pageTitle(title)}</title>
      <h1>{title}</h1>
      <p>{t('placeholder.text')}</p>
    </>
  )
}
