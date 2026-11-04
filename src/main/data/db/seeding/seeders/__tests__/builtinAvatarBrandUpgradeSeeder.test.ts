import { setupTestDatabase } from '@test-helpers/db'
import { describe, expect, it } from 'vitest'

import { agentTable, type InsertAgentRow } from '@data/db/schemas/agent'
import { assistantTable } from '@data/db/schemas/assistant'
import { seeders } from '@data/db/seeding/seederRegistry'
import { SeedRunner } from '@data/db/seeding/SeedRunner'
import { DEFAULT_ASSISTANT_SETTINGS } from '@shared/data/types/assistant'

describe('BuiltinAvatarBrandUpgradeSeeder', () => {
  const dbh = setupTestDatabase()
  const upgradeSeeders = seeders.filter((seeder) => seeder.name === 'builtinAvatarBrandUpgrade')

  function insertAgent(overrides: Partial<InsertAgentRow> = {}) {
    return dbh.db
      .insert(agentTable)
      .values({
        type: 'pi',
        name: 'Builtin agent',
        instructions: '',
        orderKey: 'a0',
        configuration: { builtin_role: 'assistant', avatar: '🤖' },
        ...overrides
      })
      .returning()
      .get()
  }

  function insertAssistant(name: string, emoji: string) {
    return dbh.db
      .insert(assistantTable)
      .values({
        name,
        emoji,
        prompt: '',
        description: '',
        settings: { ...DEFAULT_ASSISTANT_SETTINGS },
        orderKey: 'a0'
      })
      .returning()
      .get()
  }

  it('clears stock emoji avatars on builtin identities', () => {
    const assistant = insertAgent()
    const support = insertAgent({ name: 'Support', configuration: { builtin_role: 'support', avatar: '🧰' } })
    const doctor = insertAgent({ name: 'Doctor', configuration: { builtin_role: 'doctor', avatar: '🤖' } })
    const defaultAssistant = insertAssistant('SkinBuddy 助手', '😀')

    new SeedRunner(dbh.db).runAll(upgradeSeeders)

    expect(dbh.db.select().from(agentTable).all()).toEqual(
      [assistant, support, doctor].map((agent) => ({
        ...agent,
        configuration: { ...agent.configuration, avatar: '' },
        updatedAt: expect.any(Number)
      }))
    )
    expect(dbh.db.select().from(assistantTable).get()).toMatchObject({ emoji: '' })
    expect(defaultAssistant.name).toBe('SkinBuddy 助手')
  })

  it('preserves user avatars, other roles, and user assistants', () => {
    const originalAgents = [
      insertAgent({ configuration: { builtin_role: 'assistant', avatar: '🦞' } }),
      insertAgent({ configuration: { builtin_role: 'assistant', avatar: 'https://example.com/a.png' } }),
      insertAgent({ configuration: { builtin_role: 'assistant' } }),
      insertAgent({ configuration: { avatar: '🤖' } })
    ]
    const originalAssistants = [insertAssistant('SkinBuddy 助手', '🦞'), insertAssistant('My assistant', '😀')]

    new SeedRunner(dbh.db).runAll(upgradeSeeders)

    expect(dbh.db.select().from(agentTable).all()).toEqual(originalAgents)
    expect(dbh.db.select().from(assistantTable).all()).toEqual(originalAssistants)
  })

  it('is idempotent and leaves later customizations intact', () => {
    const agent = insertAgent()
    const runner = new SeedRunner(dbh.db)
    runner.runAll(upgradeSeeders)
    expect(dbh.db.select().from(agentTable).get()?.configuration.avatar).toBe('')

    dbh.db
      .update(agentTable)
      .set({ configuration: { ...agent.configuration, avatar: '🦞' } })
      .run()

    runner.runAll(upgradeSeeders)
    expect(dbh.db.select().from(agentTable).get()?.configuration.avatar).toBe('🦞')
  })
})
