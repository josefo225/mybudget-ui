import { useSearchParams } from 'react-router'
import page from '../components/Page.module.css'
import type { MessageKey } from '../i18n/t.ts'
import { t } from '../i18n/t.ts'

/** The messages a transactions list shows after an action returned to it, by URL parameter. */
const MESSAGES: [string, MessageKey][] = [
  ['created', 'transaction.createdMessage'],
  ['deleted', 'transaction.deletedMessage'],
  ['transferCreated', 'transfer.createdMessage'],
  ['transferDeleted', 'transfer.deletedMessage'],
]

/** "Transaction created." and the like, after saving or deleting returned to the list. */
export function ListMessages() {
  const [searchParams] = useSearchParams()
  return MESSAGES.filter(([name]) => searchParams.has(name)).map(([name, key]) => (
    <output key={name} className={page.saved}>
      {t(key)}
    </output>
  ))
}
