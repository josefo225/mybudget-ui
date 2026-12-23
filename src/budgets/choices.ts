import type { CategoryNode } from '../categories/types.ts'

/** A category a budget line can be for, with where it sits in the tree. */
export type CategoryChoice = {
  id: number
  /** Its ancestors' and own names from the root. */
  path: string[]
  active: boolean
  /** Its ancestors' ids from the root (empty for a root). */
  ancestorIds: number[]
}

/**
 * The categories a budget form offers, in tree order: the open ones, and those in `keep` even if
 * closed (a category closed after it was budgeted stays in the budget and the form shows it).
 */
export function categoryChoices(tree: CategoryNode[], keep: number[] = []): CategoryChoice[] {
  const visit = (nodes: CategoryNode[], path: string[], ancestorIds: number[]): CategoryChoice[] =>
    nodes.flatMap((node) => {
      const own = { id: node.id, path: [...path, node.name], active: node.active, ancestorIds }
      const below = visit(node.children, own.path, [...ancestorIds, node.id])
      return node.active || keep.includes(node.id) ? [own, ...below] : below
    })
  return visit(tree, [], [])
}

/**
 * Whether two categories can't be in the same budget: the same one, or one under the other (a
 * category covers its descendants). Siblings are fine. For the picker only: the API checks it.
 */
export function overlaps(a: CategoryChoice, b: CategoryChoice): boolean {
  return a.id === b.id || a.ancestorIds.includes(b.id) || b.ancestorIds.includes(a.id)
}
