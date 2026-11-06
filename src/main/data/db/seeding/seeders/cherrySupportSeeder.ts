import { app } from 'electron'
import { inArray } from 'drizzle-orm'
import { v4 as uuidv4 } from 'uuid'

import { agentTable as agentsTable } from '@data/db/schemas/agent'
import { agentService } from '@data/services/AgentService'
import { agentSessionService } from '@data/services/AgentSessionService'
import { BUILTIN_AGENT_ROLE, CHERRY_SUPPORT_AGENT_ID } from '@shared/ai/builtinAgent'
import type { AgentConfiguration } from '@shared/data/api/schemas/agents'
import { AGENT_WORKSPACE_TYPE } from '@shared/data/api/schemas/agentWorkspaces'

import type { DbType, ISeeder } from '../../types'

const CHERRY_SUPPORT_SEED = {
  name: {
    default: 'SkinBuddy Support',
    zh: 'SkinBuddy 反馈'
  },
  configuration: {
    avatar: '',
    permission_mode: 'acceptEdits',
    bootstrap_completed: true,
    builtin_role: BUILTIN_AGENT_ROLE.SUPPORT,
    env_vars: {}
  } satisfies AgentConfiguration
} as const

export class CherrySupportSeeder implements ISeeder {
  readonly name = 'cherrySupport'
  readonly description = 'Insert the builtin Cherry Support agent in every agent library'
  readonly executionPolicy = 'run-on-change' as const
  // Version 6 resets stale stock feedback instructions on the builtin SUPPORT agent and
  // removes the legacy "Cherry Studio 产品反馈助手" preset agent left by older builds.
  readonly version = '6'

  run(db: DbType): void {
    db.transaction((tx) => {
      agentService.clearUntrustedBuiltinSupportRolesTx(tx)
      agentService.claimBuiltinSupportIdentityTx(tx)

      // v6: remove legacy preset feedback agents left by older builds so they cannot
      // resurface as duplicates of the builtin SUPPORT agent.
      const LEGACY_PRESET_NAMES = ['Cherry Studio 产品反馈助手', 'Cherry Studio Feedback Assistant']
      const legacyPresets = tx
        .select({ id: agentsTable.id })
        .from(agentsTable)
        .where(inArray(agentsTable.name, LEGACY_PRESET_NAMES))
        .all()
      for (const preset of legacyPresets) {
        if (preset.id === CHERRY_SUPPORT_AGENT_ID) continue
        agentService.deleteAgentTx(tx, preset.id)
      }

      const existing = agentService.findBuiltinAgentByRoleTx(tx, BUILTIN_AGENT_ROLE.SUPPORT, {
        includeDeleted: true
      })
      if (existing) {
        // Migrate legacy Cherry branding and refresh avatar for existing builtin SUPPORT agents.
        const needsNameMigrate =
          existing.name === 'Cherry 支持' || existing.name === 'Cherry Support' || existing.name === '产品反馈'
        const STOCK_AVATARS = new Set(['🧰', '🤖', '💬', '😀'])
        const existingAvatar = existing.configuration?.avatar
        const needsAvatarMigrate = typeof existingAvatar === 'string' && STOCK_AVATARS.has(existingAvatar.trim())
        // v6: stock feedback instructions predate the SkinBuddy rewrite — reset them so the
        // bundled SkinBuddy template instructions take over.
        const legacyInstructions =
          typeof existing.instructions === 'string' &&
          (existing.instructions.length > 4000 || /Cherry Studio|GitHub/i.test(existing.instructions))
        if (needsNameMigrate || needsAvatarMigrate || legacyInstructions) {
          const updates: { name?: string; configuration?: Partial<AgentConfiguration>; instructions?: string } = {}
          if (needsNameMigrate) {
            updates.name = CHERRY_SUPPORT_SEED.name.zh
          }
          if (needsAvatarMigrate && existing.configuration) {
            updates.configuration = { ...existing.configuration, avatar: CHERRY_SUPPORT_SEED.configuration.avatar }
          }
          if (legacyInstructions) {
            updates.instructions = ''
          }
          agentService.updateAgentTx(tx, existing.id, updates)
        }
        return
      }

      const assistant = agentService.findBuiltinAgentByRoleTx(tx, BUILTIN_AGENT_ROLE.ASSISTANT)
      const agentId = CHERRY_SUPPORT_AGENT_ID
      const row = agentService.createAgentTx(tx, agentId, {
        id: agentId,
        type: 'claude-code',
        name: this.getNameForPreferredSystemLanguage(),
        description: '',
        instructions: '',
        model: assistant?.model ?? null,
        configuration: { ...CHERRY_SUPPORT_SEED.configuration }
      })

      if (!row) {
        throw new Error('insert succeeded but select returned no builtin Cherry Support row')
      }

      agentSessionService.createTx(tx, uuidv4(), {
        agentId,
        name: '',
        workspace: { type: AGENT_WORKSPACE_TYPE.SYSTEM }
      })
    })
  }

  private getNameForPreferredSystemLanguage(): string {
    try {
      const language = app.getPreferredSystemLanguages()[0]
      return language?.toLowerCase().startsWith('zh') ? CHERRY_SUPPORT_SEED.name.zh : CHERRY_SUPPORT_SEED.name.default
    } catch {
      return CHERRY_SUPPORT_SEED.name.default
    }
  }
}
