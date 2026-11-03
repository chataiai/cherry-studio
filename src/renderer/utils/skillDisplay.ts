import type { TFunction } from 'i18next'

import type { InstalledSkill } from '@shared/data/types/agent'

/**
 * Display-only overrides for builtin skills.
 *
 * Only the localized name/description shown in the UI are replaced; the internal
 * folder name, the frontmatter `name`, SKILLS.md tool identifiers and the
 * `mcp__cherry_tools__*` call names stay untouched so skill loading keeps working.
 */
const BUILTIN_SKILL_DISPLAY_KEYS: Record<string, { name: string; description: string }> = {
  'cherry-browser': {
    name: 'settings.skills.builtin.cherry-browser.name',
    description: 'settings.skills.builtin.cherry-browser.description'
  },
  'cherry-computer': {
    name: 'settings.skills.builtin.cherry-computer.name',
    description: 'settings.skills.builtin.cherry-computer.description'
  },
  'cherry-tool-guide': {
    name: 'settings.skills.builtin.cherry-tool-guide.name',
    description: 'settings.skills.builtin.cherry-tool-guide.description'
  }
}

export function getSkillDisplayName(skill: Pick<InstalledSkill, 'folderName' | 'name'>, t: TFunction): string {
  const keys = BUILTIN_SKILL_DISPLAY_KEYS[skill.folderName]
  return keys ? t(keys.name) : skill.name
}

export function getSkillDisplayDescription(
  skill: Pick<InstalledSkill, 'folderName' | 'description'>,
  t: TFunction
): string {
  const keys = BUILTIN_SKILL_DISPLAY_KEYS[skill.folderName]
  return keys ? t(keys.description) : (skill.description ?? '')
}
