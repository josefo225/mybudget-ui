import { Form, useActionData, useLoaderData, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { CategoryFields } from './CategoryFields.tsx'
import type { newCategoryAction, newCategoryLoader } from './newCategoryRoute.ts'

/** Creates a category: top level, or under the parent chosen (the link's `?parent=`). */
export function NewCategoryPage() {
  const { parents, parentId } = useLoaderData<typeof newCategoryLoader>()
  const result = useActionData<typeof newCategoryAction>()
  const navigation = useNavigation()
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const title = t('newCategory.title')

  return (
    <>
      <title>{pageTitle(title, t('categories.title'))}</title>
      <BackLink to="/categories" label={t('categories.back')} />
      <h1>{title}</h1>
      <Form method="post" className={page.stackedForm}>
        <CategoryFields errors={errors} parents={parents} initial={{ parentId }} />
        <div>
          <button type="submit" disabled={navigation.state !== 'idle'}>
            <Icon name="plus" />
            {t('newCategory.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}
