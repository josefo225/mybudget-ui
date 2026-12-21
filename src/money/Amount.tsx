import styles from '../components/Amount.module.css'
import type { Currency } from '../currencies/types.ts'
import { formatAmount, formatFlowAmount } from './format.ts'
import type { Flow } from './types.ts'

type AmountProps = {
  /** The API's string, e.g. "2500.5000". */
  amount: string
  currency: Currency
  /** A transaction's flow: adds its sign (+ / −) and color. Without it, only a negative amount is marked. */
  flow?: Flow
  withCode?: boolean
}

/** An amount of money; the sign always says what the color shows. */
export function Amount({ amount, currency, flow, withCode }: AmountProps) {
  const text = flow
    ? formatFlowAmount(amount, flow, currency, { withCode })
    : formatAmount(amount, currency, { withCode })
  const outflow = flow ? flow === 'OUTFLOW' : amount.startsWith('-')
  const tone = flow === 'INFLOW' ? styles.inflow : outflow ? styles.outflow : ''
  return <span className={`${styles.amount} ${tone}`.trim()}>{text}</span>
}
