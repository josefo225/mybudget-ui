import type { CategoryNode } from './types.ts'

/*
 * Reading the category tree the API sends, for display only (CLAUDE.md, Main principles): finding
 * a category, its path and the parents a form can offer. The API checks every rule again.
 */

/**
 * The deepest level a category can be at (roots are level 1), to hide "add subcategory" where
 * the API would refuse it.
 * TEMPORARY: the backend's default; the real limit is a server setting the API doesn't expose
 * yet (only `422 category.maxDepth` carries it). Replace it when the backend offers it (see
 * FEATURES.md, Phase 2).
 */
export const MAX_DEPTH = 4

/** A category with where it sits: its ancestors' and own names from the root, and its level. */
export type PlacedCategory = { node: CategoryNode; path: string[]; level: number }

/** Every category of the tree in drawing order (each parent before its children). */
export function placeAll(tree: CategoryNode[], ancestors: string[] = []): PlacedCategory[] {
  return tree.flatMap((node) => {
    const path = [...ancestors, node.name]
    return [{ node, path, level: path.length }, ...placeAll(node.children, path)]
  })
}

/** The category with this id and where it sits, or null if it isn't in the tree. */
export function findPlaced(tree: CategoryNode[], id: number): PlacedCategory | null {
  return placeAll(tree).find((placed) => placed.node.id === id) ?? null
}

/** Whether a subcategory can be added under a category at this level (it must be open too). */
export function canHaveChild(node: CategoryNode, level: number): boolean {
  return node.active && level < MAX_DEPTH
}

/** A category's path as shown: "Home › Furniture". */
export function pathLabel(path: string[]): string {
  return path.join(' › ')
}

/**
 * The parents a form offers: open categories that can take a child. When editing, never the
 * category itself or one of its descendants (`moving`), and always its current parent (`keep`),
 * even if it is closed, so the form shows it.
 */
export function parentChoices(
  tree: CategoryNode[],
  { moving, keep }: { moving?: number; keep?: number | null } = {},
): PlacedCategory[] {
  const choices: PlacedCategory[] = []
  const visit = (nodes: CategoryNode[], ancestors: string[]) => {
    for (const node of nodes) {
      if (node.id === moving) {
        continue // its whole subtree is left out
      }
      const path = [...ancestors, node.name]
      if (node.id === keep || canHaveChild(node, path.length)) {
        choices.push({ node, path, level: path.length })
      }
      visit(node.children, path)
    }
  }
  visit(tree, [])
  return choices
}
