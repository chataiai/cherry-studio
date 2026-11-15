import { eq, isNull } from 'drizzle-orm'

import { agentTable } from '@data/db/schemas/agent'
import { assistantTable } from '@data/db/schemas/assistant'
import { isProtectedBuiltinAgentRole } from '@shared/ai/builtinAgent'

import type { DbType, ISeeder } from '../../types'

/** Stock emoji avatars shipped by upstream for builtin identities. */
const STOCK_AVATAR_EMOJIS = new Set(['🍒', '😀', '💼', '🤖', '🧰', '💬'])

/** Names the builtin default assistant may have shipped with (current + legacy branding). */
const BUILTIN_ASSISTANT_NAMES = new Set([
  'SkinBuddy Assistant',
  'SkinBuddy 助手',
  'SkinBuddy 小助手',
  'Cherry Assistant',
  'Cherry 助手',
  'Cherry 小助手'
])

/**
 * Clears stock emoji avatars on builtin identities so they render the SkinBuddy
 * brand tile. User-chosen avatars outside the stock set are left untouched.
 */
export class BuiltinAvatarBrandUpgradeSeeder implements ISeeder {
  readonly name = 'builtinAvatarBrandUpgrade'
  // v2: also clear the legacy Cherry cherry emoji (🍒) that v1 did not include.
  readonly version = '2'
  readonly description = 'Clear stock emoji avatars on builtin identities and fall back to the brand tile'
  readonly executionPolicy = 'run-on-change' as const

  run(db: DbType): void {
    db.transaction(
      (tx) => {
        const agents = tx.select().from(agentTable).where(isNull(agentTable.deletedAt)).all()
        for (const agent of agents) {
          const configuration = agent.configuration
          if (!configuration || !isProtectedBuiltinAgentRole(configuration.builtin_role)) continue

          const avatarValue = configuration.avatar
          const avatar = typeof avatarValue === 'string' ? avatarValue.trim() : ''
          if (!avatar || !STOCK_AVATAR_EMOJIS.has(avatar)) continue

          tx.update(agentTable)
            .set({ configuration: { ...configuration, avatar: '' } })
            .where(eq(agentTable.id, agent.id))
            .run()
        }

        const assistants = tx.select().from(assistantTable).where(isNull(assistantTable.deletedAt)).all()
        for (const assistant of assistants) {
          if (!BUILTIN_ASSISTANT_NAMES.has(assistant.name.trim())) continue
          const emojiValue = assistant.emoji
          const emoji = typeof emojiValue === 'string' ? emojiValue.trim() : ''
          if (!emoji || !STOCK_AVATAR_EMOJIS.has(emoji)) continue

          tx.update(assistantTable).set({ emoji: '' }).where(eq(assistantTable.id, assistant.id)).run()
        }
      },
      { behavior: 'immediate' }
    )
  }
}
