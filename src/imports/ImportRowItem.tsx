import { useId, useState } from 'react'
import { CategorySearchField, type CategoryOption } from '../categories/CategorySearchField.tsx'
import { Badge } from '../components/Badge.tsx'
import page from '../components/Page.module.css'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { formatDate, formatFlowAmount } from '../money/format.ts'
import { STATUS_LABELS } from '../transactions/transactionStatuses.ts'
import { asRead } from './importForm.ts'
import styles from './ImportPreviewForm.module.css'
import type { ImportRow, ImportRowStatus } from './types.ts'

const ROW_STATUS = {
  NEW: { tone: 'info', label: 'import.status.NEW' },
  MATCHED: { tone: 'success', label: 'import.status.MATCHED' },
  IMPORTED: { tone: 'neutral', label: 'import.status.IMPORTED' },
} as const satisfies Record<ImportRowStatus, unknown>

type ImportRowItemProps = {
  row: ImportRow
  /** The row's position in the file: its fields' names end with it. */
  index: number
  currency: Currency
  /** The open categories to offer a row to create. */
  categories: CategoryOption[]
}

/**
 * One bank movement of the preview: include it or not, which recorded transaction it is (or none,
 * to create it) and, to create it, its description and category. Already imported rows can't be
 * included. The fields as read go back in a hidden field.
 */
export function ImportRowItem({ row, index, currency, categories }: ImportRowItemProps) {
  const ids = { include: useId(), match: useId(), description: useId() }
  const imported = row.status === 'IMPORTED'
  // The suggested match, or "" to create it: a row to create shows its description and category.
  const [match, setMatch] = useState(row.transactionId === null ? '' : String(row.transactionId))
  const status = ROW_STATUS[row.status]
  const bankText = row.bankDescription ?? row.description
  const amount = formatFlowAmount(row.amount, row.type, currency)

  return (
    <li className={imported ? `${styles.row} ${styles.imported}` : styles.row}>
      <input type="hidden" name="row" value={JSON.stringify(asRead(row))} />
      <div className={styles.movement}>
        <input
          id={ids.include}
          type="checkbox"
          name="include"
          value={index}
          defaultChecked={!imported}
          disabled={imported}
        />
        <label htmlFor={ids.include} className={styles.movementLabel}>
          <span>{formatDate(row.date)}</span>
          <span className={styles.bankText}>{bankText}</span>
          <span className={styles.amount}>{amount}</span>
        </label>
        <Badge tone={status.tone}>{t(status.label)}</Badge>
      </div>
      {!imported && (
        <div className={styles.fields}>
          {row.matches.length > 0 && (
            <div className={page.field}>
              <label htmlFor={ids.match}>{t('import.match')}</label>
              <select
                id={ids.match}
                name={`transactionId-${index}`}
                value={match}
                onChange={(event) => setMatch(event.currentTarget.value)}
              >
                {row.matches.map((option) => (
                  <option key={option.id} value={option.id}>
                    {t('import.matchOption', {
                      date: formatDate(option.date),
                      description: option.description,
                      status: t(STATUS_LABELS[option.status]),
                    })}
                    {option.transferTransactionId !== null ? ` ${t('import.transferTag')}` : ''}
                  </option>
                ))}
                <option value="">{t('import.createIt')}</option>
              </select>
            </div>
          )}
          {match === '' && (
            <>
              <div className={page.field}>
                <label htmlFor={ids.description}>{t('import.description')}</label>
                <input
                  id={ids.description}
                  name={`description-${index}`}
                  autoComplete="off"
                  maxLength={255}
                  defaultValue={row.description}
                />
              </div>
              <CategorySearchField
                label={t('transaction.category')}
                options={categories}
                initialId={row.category?.id ?? null}
                error={undefined}
                names={{ id: `categoryId-${index}`, name: `categoryName-${index}` }}
              />
            </>
          )}
        </div>
      )}
    </li>
  )
}
