import type { CategoryNode } from '../categories/types.ts'

/** A category of the test tree: open, no description, version 0 unless given. */
export function node(
  id: number,
  name: string,
  parentId: number | null,
  fields: Partial<CategoryNode> = {},
): CategoryNode {
  return { id, name, description: null, parentId, active: true, version: 0, children: [], ...fields }
}

/**
 * The test tree: Food › Groceries; Home › Furniture › Room › Bed (Bed at the last level, 4);
 * Old, closed.
 */
export function testTree(): CategoryNode[] {
  return [
    node(1, 'Food', null, { children: [node(2, 'Groceries', 1, { description: 'Weekly shopping' })] }),
    node(3, 'Home', null, {
      children: [
        node(4, 'Furniture', 3, {
          children: [node(5, 'Room', 4, { children: [node(6, 'Bed', 5)] })],
        }),
      ],
    }),
    node(7, 'Old', null, { active: false }),
  ]
}
