import { Badge } from '../components/Badge.tsx'
import { t } from '../i18n/t.ts'
import type { RecurringTransaction } from './types.ts'

type RuleStatusProps = {
  rule: RecurringTransaction
}

/** A rule's status as a badge: open, finished (past its end date) or closed. */
export function RuleStatus({ rule }: RuleStatusProps) {
  if (!rule.active) {
    return <Badge tone="neutral">{t('recurring.closed')}</Badge>
  }
  return rule.nextDate === null ? (
    <Badge tone="info">{t('recurring.finished')}</Badge>
  ) : (
    <Badge tone="success">{t('recurring.open')}</Badge>
  )
}
