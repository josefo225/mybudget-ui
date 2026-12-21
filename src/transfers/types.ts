import type { Transaction } from '../transactions/types.ts'

/** A transfer as the API answers it (`TransferResponse`): its two linked transactions. */
export type Transfer = {
  /** The OUTFLOW side, with its exact amount. */
  from: Transaction
  /** The INFLOW side, with its exact amount. */
  to: Transaction
  /** `to.amount / from.amount`, rounded to the user's rateDecimals: shown, never sent back. */
  rate: string
}
