/** A category form's values as the API reads them: no parent (top level) is sent as null. */
export function categoryBody(form: FormData) {
  const parentId = String(form.get('parentId') ?? '')
  return {
    name: String(form.get('name') ?? ''),
    // A blank description is saved as null by the backend.
    description: String(form.get('description') ?? ''),
    parentId: parentId ? Number(parentId) : null,
  }
}
