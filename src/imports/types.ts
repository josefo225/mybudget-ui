import type { Flow } from '../money/types.ts'
import type { TransactionStatus } from '../transactions/types.ts'

/** The file formats the backend reads: BAC's statement (.xls) or mybudget's own CSV. */
export type ImportFormat = 'BAC' | 'CUSTOM'

/** A row of the preview: new (it will be created), matched (probably recorded) or already imported. */
export type ImportRowStatus = 'NEW' | 'MATCHED' | 'IMPORTED'

/** A recorded transaction a row can be. */
export type ImportMatch = {
  id: number
  date: string
  description: string
  category: { id: number; name: string } | null
  status: TransactionStatus
  /** Not null when it is a side of a transfer. */
  transferTransactionId: number | null
}

/** A bank movement read from the file (`POST /accounts/{id}/imports/preview`). */
export type ImportRow = {
  status: ImportRowStatus
  date: string
  description: string
  type: Flow
  amount: string
  /** The file's own rate for this row, or null. */
  exchangeRate: string | null
  /** The file's category (the custom CSV's path), or null. */
  category: { id: number; name: string } | null
  bankReference: string | null
  bankDescription: string | null
  /** The suggested match (MATCHED), or null. */
  transactionId: number | null
  /** Every transaction the row can be, the most likely first. */
  matches: ImportMatch[]
}

export type ImportPreview = { rows: ImportRow[] }

/** What saving the confirmed rows did (`POST /accounts/{id}/imports`). */
export type ImportResult = { created: number; matched: number; skipped: number }

/** The fields of a row sent back exactly as the preview gave them (they tell the bank's movements apart). */
export type ImportRowAsRead = Pick<
  ImportRow,
  'date' | 'description' | 'type' | 'amount' | 'exchangeRate' | 'bankReference' | 'bankDescription'
> & { categoryId: number | null }
