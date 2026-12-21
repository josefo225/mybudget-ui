import { Link, useLocation } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { backState } from '../components/backTo.ts'
import { Icon } from '../components/Icon.tsx'
import { t } from '../i18n/t.ts'
import styles from './CategoryTree.module.css'
import { canHaveChild } from './tree.ts'
import type { CategoryNode } from './types.ts'

type CategoryTreeProps = {
  nodes: CategoryNode[]
  /** The level of `nodes` (roots are 1). */
  level?: number
  /** Names the outermost list for screen readers. */
  label?: string
}

/** The category tree as nested lists, drawn as the API sends it. */
export function CategoryTree({ nodes, level = 1, label }: CategoryTreeProps) {
  const location = useLocation()
  return (
    <ul className={level === 1 ? styles.tree : styles.branch} aria-label={label}>
      {nodes.map((node) => (
        <li key={node.id}>
          <div className={styles.row}>
            <Link to={`/categories/${node.id}`} state={backState(location)} className={styles.name}>
              {node.name}
            </Link>
            {!node.active && <Badge tone="neutral">{t('categories.closed')}</Badge>}
            {node.description && <span className={styles.description}>{node.description}</span>}
            {canHaveChild(node, level) && (
              <Link
                to={`/categories/new?parent=${node.id}`}
                state={backState(location)}
                className={styles.add}
                aria-label={t('categories.addChildTo', { name: node.name })}
              >
                <Icon name="plus" size={18} />
                {t('categories.addChild')}
              </Link>
            )}
          </div>
          {node.children.length > 0 && <CategoryTree nodes={node.children} level={level + 1} />}
        </li>
      ))}
    </ul>
  )
}
