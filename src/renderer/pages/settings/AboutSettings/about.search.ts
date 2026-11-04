import type { SettingsSearchEntry } from '../settingsSearch/types'

export const route = '/settings/about'

// Actionable rows only: the about page currently exposes just the debug-tools
// row, so the index only covers that anchor.
export const entries: SettingsSearchEntry[] = [
  {
    anchorId: 'debug-tools',
    titleKey: 'settings.about.debug.title',
    groupKey: 'settings.about.label'
  }
]
