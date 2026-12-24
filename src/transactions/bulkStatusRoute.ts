import type { ActionFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { ApiError } from '../api/ApiError.ts'
import { runAction, type ActionResult } from '../api/runAction.ts'
import { CHOOSABLE_STATUSES } from './transactionStatuses.ts'
import type { Transaction, TransactionStatus } from './types.ts'

/** What a bulk status change saved: how many transactions now have which status. */
export type BulkStatusSaved = { count: number; status: TransactionStatus }

/**
 * A transactions list's action: moves the transactions sent (`transaction` fields, "id:version")
 * to `status` together, all or none (`PATCH /transactions/status`). Errors stay on the list,
 * also a 404 (one was deleted elsewhere), which the list can name.
 */
export async function bulkStatusAction({
  request,
}: ActionFunctionArgs): Promise<ActionResult<BulkStatusSaved>> {
  const form = await request.formData()
  const sent = form.get('status')
  const status = CHOOSABLE_STATUSES.find((choice) => choice === sent)
  if (!status) {
    // The list's buttons only send these.
    throw new Error(`Not a status to change to: ${String(sent)}`)
  }
  const transactions = form.getAll('transaction').map((value) => {
    const [id, version] = String(value).split(':')
    return { id: Number(id), version: Number(version) }
  })
  try {
    return await runAction(async () => {
      const changed = await api.patch<Transaction[]>('/transactions/status', { status, transactions })
      return { count: changed.length, status }
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { status: 'error', error }
    }
    throw error
  }
}
