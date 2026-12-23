import type { ActionFunctionArgs } from 'react-router'
import { describe, expect, it } from 'vitest'
import { jsonResponse } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { mockImportBackend, rows } from '../test/imports.ts'
import { importAction } from './importRoute.ts'

/**
 * The action's preview step, called directly with the form it reads: in these tests the router
 * can't carry a jsdom file into a request (see ImportPage.test).
 */
function previewArgs(fields: FormData): ActionFunctionArgs {
  const request = { formData: async () => fields }
  return { request, params: { id: '1' }, context: {} } as unknown as ActionFunctionArgs
}

function previewForm() {
  const fields = new FormData()
  fields.append('intent', 'preview')
  fields.append('format', 'BAC')
  fields.append('file', new File(['statement'], 'statement.xls', { type: 'application/vnd.ms-excel' }))
  return fields
}

describe('import action, preview', () => {
  it('sends the format and the file to the preview, and returns its rows', async () => {
    const requests = mockImportBackend()
    await logInAs()

    const result = await importAction(previewArgs(previewForm()))

    expect(result).toEqual({ status: 'saved', data: { rows } })
    const upload = requests[0]
    expect(upload.method).toBe('POST')
    expect(upload.url.pathname).toMatch(/\/accounts\/1\/imports\/preview$/)
    const sent = upload.body instanceof FormData ? upload.body : new FormData()
    expect(sent.get('format')).toBe('BAC')
    const file = sent.get('file')
    expect(file instanceof File ? file.name : null).toBe('statement.xls')
  })

  it('returns the error when the file is not of the chosen format', async () => {
    mockImportBackend({
      preview: () =>
        jsonResponse(422, { status: 422, code: 'import.invalidFile', args: {}, requestId: 'req-422' }),
    })
    await logInAs()

    const result = await importAction(previewArgs(previewForm()))

    expect(result).toMatchObject({
      status: 'error',
      error: { code: 'import.invalidFile', requestId: 'req-422' },
    })
  })
})
