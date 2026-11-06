import { and, eq } from 'drizzle-orm'

import { preferenceTable } from '@data/db/schemas/preference'
import {
  createSidebarShortcutId,
  type SidebarShortcutItem,
  type SidebarShortcutTarget
} from '@shared/data/preference/preferenceTypes'

import type { DbType, ISeeder } from '../../types'

const SHORTCUT_KEY = 'ui.sidebar_shortcut'
const LEGACY_FAVORITES_KEY = 'ui.sidebar.favorites'

const WORKBENCH_TARGET: SidebarShortcutTarget = {
  kind: 'resource',
  locator: { providerId: 'core.app', resourceId: 'workbench' }
}

const WORKBENCH_SHORTCUT: SidebarShortcutItem = {
  type: 'shortcut',
  id: createSidebarShortcutId(WORKBENCH_TARGET),
  target: WORKBENCH_TARGET
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export class SidebarWorkbenchSeeder implements ISeeder {
  readonly name = 'sidebar-workbench'
  readonly version = '1'
  readonly description = 'Append workbench shortcut to sidebar for existing installations'

  run(db: DbType): void {
    // --- ui.sidebar_shortcut ---------------------------------------------------
    const [shortcutRow] = db
      .select({ value: preferenceTable.value })
      .from(preferenceTable)
      .where(and(eq(preferenceTable.scope, 'default'), eq(preferenceTable.key, SHORTCUT_KEY)))
      .all()

    if (Array.isArray(shortcutRow?.value)) {
      const hasWorkbench = shortcutRow.value.some((item) => {
        if (!isRecord(item)) return false
        const typed = item as unknown as SidebarShortcutItem
        if (typed.target?.locator?.resourceId === 'workbench') return true
        if (typeof item.id === 'string' && item.id.includes(':workbench')) return true
        return false
      })

      if (!hasWorkbench) {
        db.update(preferenceTable)
          .set({ value: [...shortcutRow.value, WORKBENCH_SHORTCUT] })
          .where(and(eq(preferenceTable.scope, 'default'), eq(preferenceTable.key, SHORTCUT_KEY)))
          .run()
      }
    }

    // --- ui.sidebar.favorites (legacy pre-shortcut format) --------------------
    const [legacyRow] = db
      .select({ value: preferenceTable.value })
      .from(preferenceTable)
      .where(and(eq(preferenceTable.scope, 'default'), eq(preferenceTable.key, LEGACY_FAVORITES_KEY)))
      .all()

    if (Array.isArray(legacyRow?.value)) {
      const hasWorkbench = legacyRow.value.some(
        (item) => isRecord(item) && item.id === 'workbench'
      )
      if (!hasWorkbench) {
        db.update(preferenceTable)
          .set({ value: [...legacyRow.value, { id: 'workbench', type: 'app' }] })
          .where(and(eq(preferenceTable.scope, 'default'), eq(preferenceTable.key, LEGACY_FAVORITES_KEY)))
          .run()
      }
    }
  }
}
