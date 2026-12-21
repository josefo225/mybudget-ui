import { useId, useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t, type MessageKey } from '../i18n/t.ts'
import type { settingsAction } from './settingsRoute.ts'
import type { Setting } from './types.ts'

type DecimalsSettingFormProps = {
  name: 'amountDecimals' | 'rateDecimals'
  /** The stored setting, or undefined while it isn't set (the backend uses `max`). */
  setting: Setting | undefined
  /** The most decimals allowed, also the backend's default. */
  max: number
  title: MessageKey
  label: MessageKey
  hint: MessageKey
}

/** The editable values as a key: compared as text, since a reload gives new objects. */
function valuesKey(value: unknown, description: unknown): string {
  return JSON.stringify([value, description])
}

/**
 * One decimals setting: how many decimals the API answers with (only the display changes), with
 * an optional description. Created the first time it is saved, then changed with its version.
 */
export function DecimalsSettingForm({ name, setting, max, title, label, hint }: DecimalsSettingFormProps) {
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof settingsAction>({ key: `setting-${name}` })
  const ids = { heading: useId(), value: useId(), hint: useId(), description: useId(), error: useId() }
  const savedValues = valuesKey(setting?.value ?? String(max), setting?.description ?? '')
  // The saved values (and version) the user changed: new ones (the form starts again) have none.
  const savedKey = `${setting?.version ?? 'new'}:${savedValues}`
  const [changedFrom, setChangedFrom] = useState<string | null>(null)
  const changed = changedFrom === savedKey
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const choices = Array.from({ length: max + 1 }, (_, decimals) => String(decimals))

  // Save is only useful once a value differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget)
    const differs = valuesKey(form.get('value'), form.get('description')) !== savedValues
    setChangedFrom(differs ? savedKey : null)
  }

  return (
    <section aria-labelledby={ids.heading} className={page.card}>
      <h2 id={ids.heading}>
        <Icon name="settings" />
        {t(title)}
      </h2>
      {/* A new version (saved here or elsewhere) shows the values as they are now. */}
      <fetcher.Form method="post" key={savedKey} onChange={handleChange} className={page.stackedForm}>
        <input type="hidden" name="name" value={name} />
        {setting && <input type="hidden" name="version" value={setting.version} />}
        <div className={page.field}>
          <label htmlFor={ids.value}>{t(label)}</label>
          <select
            id={ids.value}
            name="value"
            defaultValue={setting?.value ?? String(max)}
            aria-describedby={ids.hint}
          >
            {choices.map((decimals) => (
              <option key={decimals} value={decimals}>
                {decimals}
              </option>
            ))}
          </select>
          <p id={ids.hint} className={page.hint}>
            {t(hint)} {!setting && t('settings.notSet', { value: max })}
          </p>
        </div>
        <div className={page.field}>
          <label htmlFor={ids.description}>{t('settings.description')}</label>
          <input
            id={ids.description}
            name="description"
            autoComplete="off"
            maxLength={255}
            defaultValue={setting?.description ?? ''}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? ids.error : undefined}
          />
          <FieldError id={ids.error} error={errors.description} />
        </div>
        <div>
          <button type="submit" disabled={!changed || fetcher.state !== 'idle'}>
            <Icon name="save" />
            {t('settings.submit')}
          </button>
        </div>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('settings.saved')}</output>}
    </section>
  )
}
