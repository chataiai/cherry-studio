import { and, asc, eq, isNull } from 'drizzle-orm'

import { assistantTable } from '@data/db/schemas/assistant'
import { preferenceTable } from '@data/db/schemas/preference'
import { loggerService } from '@logger'
import { CHERRYAI_DEFAULT_UNIQUE_MODEL_ID } from '@shared/data/presets/cherryai'
import { DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID } from '@shared/data/presets/deepseek'
import { DEFAULT_ASSISTANT_PROMPT } from '@shared/data/presets/defaultAssistant'

import type { DbType, ISeeder } from '../../types'
import { ensureDeepseekProviderTx } from './deepseekProviderSeeder'
import { DEFAULT_MODEL_PREFERENCE_KEYS } from './cherryaiDefaultModelSeeder'

const logger = loggerService.withContext('DefaultAssistantUpgradeSeeder')

const DEFAULT_MODEL_PREFERENCE_SCOPE = 'default' as const

/** Legacy stock assistant prompt text (pre- SkinBuddy rewrite) that must not survive. */
const LEGACY_PROMPT_PATTERN = /Cherry Studio|CherryAI|替你操作|GitHub/i
/** Dead avatar URLs stored in the emoji column render as broken images; '' falls back to the brand tile. */
const DEAD_URL_EMOJI_PATTERN = /^(https?:|data:|file:)/i

/**
 * Repairs the default assistant row on databases seeded by older builds:
 * 1. Drops dead-URL avatars so the brand tile renders (broken-image fix).
 * 2. Rewrites legacy Cherry Studio stock prompts with the SkinBuddy introduction.
 * 3. Repoints CherryAI model references (assistant default + model preferences) to DeepSeek,
 *    which is always available, instead of the unconfigured CherryAI provider.
 */
export class DefaultAssistantUpgradeSeeder implements ISeeder {
  readonly name = 'defaultAssistantUpgrade'
  readonly description =
    'Repair default assistant avatar/prompt branding and ensure the DeepSeek model fallback'
  readonly executionPolicy = 'run-on-change' as const
  readonly version = '1'

  run(db: DbType): void {
    db.transaction((tx) => {
      // The DeepSeek fallback target rows must exist before repointing model references.
      ensureDeepseekProviderTx(tx)

      // The default assistant is the bootstrap-seeded first row (lowest order key).
      const [assistant] = tx
        .select()
        .from(assistantTable)
        .where(isNull(assistantTable.deletedAt))
        .orderBy(asc(assistantTable.orderKey))
        .limit(1)
        .all()

      if (assistant) {
        const updates: Partial<typeof assistantTable.$inferInsert> = {}

        const emoji = (assistant.emoji ?? '').trim()
        if (emoji && DEAD_URL_EMOJI_PATTERN.test(emoji)) {
          updates.emoji = ''
        }

        const prompt = assistant.prompt ?? ''
        if (prompt && LEGACY_PROMPT_PATTERN.test(prompt)) {
          updates.prompt = DEFAULT_ASSISTANT_PROMPT
        }

        if (assistant.modelId === CHERRYAI_DEFAULT_UNIQUE_MODEL_ID) {
          updates.modelId = DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID
        }

        if (Object.keys(updates).length > 0) {
          tx.update(assistantTable).set(updates).where(eq(assistantTable.id, assistant.id)).run()
          logger.info('Repaired default assistant row', { assistantId: assistant.id, fields: Object.keys(updates) })
        }
      }

      // Default model preferences left on the unconfigured CherryAI provider by the v1->v2
      // migration would fail at request time ("client secret not configured") — repoint to DeepSeek.
      for (const key of DEFAULT_MODEL_PREFERENCE_KEYS) {
        const [row] = tx
          .select({ value: preferenceTable.value })
          .from(preferenceTable)
          .where(and(eq(preferenceTable.scope, DEFAULT_MODEL_PREFERENCE_SCOPE), eq(preferenceTable.key, key)))
          .limit(1)
          .all()

        if (row?.value === CHERRYAI_DEFAULT_UNIQUE_MODEL_ID) {
          tx.update(preferenceTable)
            .set({ value: DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID })
            .where(and(eq(preferenceTable.scope, DEFAULT_MODEL_PREFERENCE_SCOPE), eq(preferenceTable.key, key)))
            .run()
          logger.warn('Repointed default model preference from CherryAI to DeepSeek', { key })
        }
      }
    })
  }
}
