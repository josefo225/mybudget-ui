/** A category as the API answers it (`CategoryResponse`). */
export type Category = {
  id: number
  name: string
  /** Null when not given. */
  description: string | null
  /** Null for a root (level 1). */
  parentId: number | null
  active: boolean
  version: number
}

/** A category in the tree of `GET /categories`: its children nested, each level sorted by name. */
export type CategoryNode = Category & { children: CategoryNode[] }
