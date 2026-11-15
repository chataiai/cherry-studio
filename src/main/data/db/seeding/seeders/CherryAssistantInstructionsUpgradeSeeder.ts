import { createHash } from 'node:crypto'

import { eq, isNull } from 'drizzle-orm'
import { app } from 'electron'

import { agentTable } from '@data/db/schemas/agent'
import { agentSessionMessageTable } from '@data/db/schemas/agentSessionMessage'
import { assistantTable } from '@data/db/schemas/assistant'
import { messageTable } from '@data/db/schemas/message'
import { isProtectedBuiltinAgentRole } from '@shared/ai/builtinAgent'
import { DEFAULT_ASSISTANT_PROMPT, getDefaultAssistantNameForLocale } from '@shared/data/presets/defaultAssistant'
import type { MessageSnapshot } from '@shared/data/types/message'

import type { DbType, ISeeder } from '../../types'

// Match the exact shipped UTF-8 text from 3b7a1c5ca6^; even one-byte user edits must survive.
const LEGACY_INSTRUCTION_HASHES = new Set([
  'f23ecf9c6b7524a6b181ac7f5a1dd8611e0740fd3810ce890478a8d5e5ddc127',
  '96529463aa7f4a9a8043103fbd082d30c6e431208bfe21a1edd989a294f84e69'
])

/**
 * Content-based detection for CS-era stock instructions that did not ship with one of the
 * exact legacy hashes above (e.g. a different CS build, or user-touched-but-still-branded
 * prompts recovered via full data-directory migration). "Cherry Studio" / "CherryAI" /
 * "替你操作" are SkinBuddy-free CS branding signals; deliberately excludes "GitHub" so a
 * user's custom instructions that legitimately mention GitHub are not clobbered.
 */
const LEGACY_INSTRUCTION_PATTERN = /Cherry Studio|CherryAI|替你操作/i

/** Stock CS display names that must become the branded SkinBuddy names. */
const LEGACY_AGENT_NAME_PATTERN = /^Cherry\s*(小助手|助手|Assistant)$/i
const LEGACY_ASSISTANT_NAME_PATTERN = /^Cherry\s*(小助手|助手|Assistant)$/i

/** Names the builtin default assistant may have shipped with (current + legacy branding). */
const BUILTIN_ASSISTANT_NAMES = new Set([
  'SkinBuddy Assistant',
  'SkinBuddy 助手',
  'SkinBuddy 小助手',
  'Cherry Assistant',
  'Cherry 助手',
  'Cherry 小助手'
])

/** zh-CN name the bundled `cherry-assistant` agent template ships (resources/builtin-agents). */
const BUILTIN_ASSISTANT_AGENT_NAME = 'SkinBuddy 小助手'

/** Stock emoji avatars (incl. the legacy Cherry emoji) frozen into old message snapshots. */
const STOCK_SNAPSHOT_EMOJIS = new Set(['🍒', '😀', '💼', '🤖', '🧰', '💬'])

export class CherryAssistantInstructionsUpgradeSeeder implements ISeeder {
  readonly name = 'cherryAssistantInstructionsUpgrade'
  readonly description = 'Restore bundled instructions and SkinBuddy naming for legacy Cherry Assistant rows'
  readonly executionPolicy = 'run-on-change' as const
  // v2: also reset CS-branded assistant instructions detected by content pattern, not only
  // exact legacy hashes, so data-migrated databases drop the old CS copy.
  // v3: rename the migrated "Cherry 小助手"/"Cherry 助手" rows to the SkinBuddy names and
  // restore the default assistant prompt, so a CS-era database stops showing CS branding in
  // the Agents list and in chat replies.
  // v4: rewrite the name/emoji frozen into historical message snapshots (chat + agent
  // sessions), so old bubbles stop showing "Cherry 助手" and the cherry emoji. Only
  // snapshots whose author id belongs to a builtin identity (or a legacy orphan name) are
  // touched; user-authored agents keep their own name and avatar.
  readonly version = '4'

  run(db: DbType): void {
    db.transaction(
      (tx) => {
        const agents = tx.select().from(agentTable).where(isNull(agentTable.deletedAt)).all()
        for (const agent of agents) {
          if (agent.configuration.builtin_role !== 'assistant') continue
          const updates: Partial<typeof agentTable.$inferInsert> = {}

          if (LEGACY_AGENT_NAME_PATTERN.test(agent.name.trim())) {
            updates.name = BUILTIN_ASSISTANT_AGENT_NAME
          }

          const instructions = agent.instructions ?? ''
          if (instructions) {
            const hash = createHash('sha256').update(instructions, 'utf8').digest('hex')
            if (LEGACY_INSTRUCTION_HASHES.has(hash) || LEGACY_INSTRUCTION_PATTERN.test(instructions)) {
              updates.instructions = ''
            }
          }

          if (Object.keys(updates).length === 0) continue
          tx.update(agentTable).set(updates).where(eq(agentTable.id, agent.id)).run()
        }

        const assistants = tx.select().from(assistantTable).where(isNull(assistantTable.deletedAt)).all()
        for (const assistant of assistants) {
          const updates: Partial<typeof assistantTable.$inferInsert> = {}

          if (LEGACY_ASSISTANT_NAME_PATTERN.test(assistant.name.trim())) {
            updates.name = this.getDefaultAssistantName()
          }

          const prompt = assistant.prompt ?? ''
          if (!prompt.trim() || LEGACY_INSTRUCTION_PATTERN.test(prompt)) {
            updates.prompt = DEFAULT_ASSISTANT_PROMPT
          }

          if (Object.keys(updates).length === 0) continue
          tx.update(assistantTable).set(updates).where(eq(assistantTable.id, assistant.id)).run()
        }

        // v4: refreshed branded name per builtin author id.
        const brandedNames = new Map<string, string>()
        for (const agent of agents) {
          if (!isProtectedBuiltinAgentRole(agent.configuration?.builtin_role)) continue
          brandedNames.set(
            agent.id,
            LEGACY_AGENT_NAME_PATTERN.test(agent.name.trim()) ? BUILTIN_ASSISTANT_AGENT_NAME : agent.name
          )
        }
        for (const assistant of assistants) {
          if (!BUILTIN_ASSISTANT_NAMES.has(assistant.name.trim())) continue
          brandedNames.set(
            assistant.id,
            LEGACY_ASSISTANT_NAME_PATTERN.test(assistant.name.trim()) ? this.getDefaultAssistantName() : assistant.name
          )
        }

        const defaultName = this.getDefaultAssistantName()
        const migrateSnapshots = (
          rows: Array<{ id: string; messageSnapshot: MessageSnapshot | null }>,
          update: (id: string, snapshot: MessageSnapshot) => void
        ) => {
          for (const row of rows) {
            const snapshot = row.messageSnapshot
            if (!snapshot) continue
            const brandedName = brandedNames.get(snapshot.id)
            // Orphan snapshots (builtin row deleted) are still rebranded when the frozen
            // name is exactly the legacy Cherry name.
            const isLegacyOrphan = !brandedName && LEGACY_ASSISTANT_NAME_PATTERN.test((snapshot.name ?? '').trim())
            if (!brandedName && !isLegacyOrphan) continue

            const nextName = brandedName ?? defaultName
            const emoji = (snapshot.emoji ?? '').trim()
            const nextEmoji = STOCK_SNAPSHOT_EMOJIS.has(emoji) ? '' : snapshot.emoji
            if (snapshot.name === nextName && snapshot.emoji === nextEmoji) continue
            update(row.id, { ...snapshot, name: nextName, emoji: nextEmoji })
          }
        }

        const chatMessages = tx
          .select({ id: messageTable.id, messageSnapshot: messageTable.messageSnapshot })
          .from(messageTable)
          .all()
        migrateSnapshots(chatMessages, (id, snapshot) => {
          tx.update(messageTable).set({ messageSnapshot: snapshot }).where(eq(messageTable.id, id)).run()
        })

        const sessionMessages = tx
          .select({ id: agentSessionMessageTable.id, messageSnapshot: agentSessionMessageTable.messageSnapshot })
          .from(agentSessionMessageTable)
          .all()
        migrateSnapshots(sessionMessages, (id, snapshot) => {
          tx.update(agentSessionMessageTable)
            .set({ messageSnapshot: snapshot })
            .where(eq(agentSessionMessageTable.id, id))
            .run()
        })
      },
      { behavior: 'immediate' }
    )
  }

  private getDefaultAssistantName(): string {
    try {
      return getDefaultAssistantNameForLocale(app.getPreferredSystemLanguages()[0])
    } catch {
      return getDefaultAssistantNameForLocale()
    }
  }
}
