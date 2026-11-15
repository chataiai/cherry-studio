import { setupTestDatabase } from '@test-helpers/db'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import { agentTable, type InsertAgentRow } from '@data/db/schemas/agent'
import { appStateTable } from '@data/db/schemas/appState'
import { assistantTable, type InsertAssistantRow } from '@data/db/schemas/assistant'
import { seeders } from '@data/db/seeding/seederRegistry'
import { SeedRunner } from '@data/db/seeding/SeedRunner'
import { DEFAULT_ASSISTANT_PROMPT, DEFAULT_ASSISTANT_SEED } from '@shared/data/presets/defaultAssistant'

import stock from './fixtures/cherry-assistant-3b7a1c5ca6-parent-instructions.json'

describe('CherryAssistantInstructionsUpgradeSeeder', () => {
  const dbh = setupTestDatabase()
  const upgradeSeeders = seeders.filter((seeder) => seeder.name === 'cherryAssistantInstructionsUpgrade')

  function insertAgent(overrides: Partial<InsertAgentRow> = {}) {
    return dbh.db
      .insert(agentTable)
      .values({
        type: 'pi',
        name: 'My assistant',
        instructions: stock.instructions['en-US'],
        orderKey: 'a0',
        configuration: { builtin_role: 'assistant', permission_mode: 'default' },
        ...overrides
      })
      .returning()
      .get()
  }

  function insertAssistant(overrides: Partial<InsertAssistantRow> = {}) {
    return dbh.db
      .insert(assistantTable)
      .values({
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Cherry 助手',
        emoji: '',
        prompt: '',
        settings: DEFAULT_ASSISTANT_SEED.settings,
        orderKey: 'a0',
        ...overrides
      })
      .returning()
      .get()
  }

  it.each(['Cherry 小助手', 'Cherry 助手', 'Cherry Assistant'])(
    'renames the migrated agent %s to the bundled SkinBuddy name',
    (legacyName) => {
      const agent = insertAgent({ name: legacyName })

      new SeedRunner(dbh.db).runAll(upgradeSeeders)

      const updated = dbh.db.select().from(agentTable).where(eq(agentTable.id, agent.id)).get()
      expect(updated?.name).toBe('SkinBuddy 小助手')
      expect(updated?.instructions).toBe('')
    }
  )

  it('keeps user-defined agent names untouched', () => {
    const agent = insertAgent({ name: '我的写作助手', instructions: 'Write code for me.' })

    new SeedRunner(dbh.db).runAll(upgradeSeeders)

    const updated = dbh.db.select().from(agentTable).where(eq(agentTable.id, agent.id)).get()
    expect(updated?.name).toBe('我的写作助手')
  })

  it('renames the legacy CS default assistant and restores its prompt', () => {
    const assistant = insertAssistant()

    new SeedRunner(dbh.db).runAll(upgradeSeeders)

    const updated = dbh.db.select().from(assistantTable).where(eq(assistantTable.id, assistant.id)).get()
    expect(updated?.name).toMatch(/^SkinBuddy (助手|Assistant)$/)
    expect(updated?.prompt).toBe(DEFAULT_ASSISTANT_PROMPT)
  })

  it('preserves a customized assistant name and prompt', () => {
    const assistant = insertAssistant({ name: '美业顾问', prompt: '你是我的美业顾问，用中文回答。' })

    new SeedRunner(dbh.db).runAll(upgradeSeeders)

    const updated = dbh.db.select().from(assistantTable).where(eq(assistantTable.id, assistant.id)).get()
    expect(updated?.name).toBe('美业顾问')
    expect(updated?.prompt).toBe('你是我的美业顾问，用中文回答。')
  })

  it('replaces a CS-branded assistant prompt even when the name is custom', () => {
    const assistant = insertAssistant({
      name: '我的助手',
      prompt: '你是 Cherry Studio 的助手，请介绍 Cherry Studio 功能。'
    })

    new SeedRunner(dbh.db).runAll(upgradeSeeders)

    const updated = dbh.db.select().from(assistantTable).where(eq(assistantTable.id, assistant.id)).get()
    expect(updated?.name).toBe('我的助手')
    expect(updated?.prompt).toBe(DEFAULT_ASSISTANT_PROMPT)
  })

  it.each(['en-US', 'zh-CN'] as const)(
    'upgrades %s stock on an existing installation and preserves other fields',
    (locale) => {
      const agent = insertAgent({ instructions: stock.instructions[locale] })
      dbh.db
        .insert(appStateTable)
        .values([
          { key: 'seedRunner:bootstrapCompleted', value: { completedAt: 1 } },
          { key: 'seed:cherryAssistant', value: { version: '2' } }
        ])
        .run()

      new SeedRunner(dbh.db).runAll(upgradeSeeders)

      expect(dbh.db.select().from(agentTable).all()).toEqual([
        { ...agent, instructions: '', updatedAt: expect.any(Number) }
      ])
    }
  )

  it('preserves custom non-branded bytes, other roles, blank instructions, and deleted assistants', () => {
    const custom = insertAgent({ instructions: 'Write code for me.' })
    const trailingSpace = insertAgent({ instructions: `${stock.instructions['en-US']} ` })
    const caseEdited = insertAgent({ instructions: stock.instructions['en-US'].replace('advisor', 'Advisor') })
    const zhEdited = insertAgent({ instructions: `${stock.instructions['zh-CN'].slice(0, -1)}。` })
    const blank = insertAgent({ instructions: '' })
    const whitespace = insertAgent({ instructions: ' \n' })
    const noRole = insertAgent({ configuration: {} })
    const support = insertAgent({ configuration: { builtin_role: 'support' } })
    const doctor = insertAgent({ configuration: { builtin_role: 'doctor' } })
    const deleted = insertAgent({ deletedAt: 1 })

    new SeedRunner(dbh.db).runAll(upgradeSeeders)

    // CS-branded stock (even user-touched) is reset so the SkinBuddy bundle takes over.
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, trailingSpace.id)).get()?.instructions).toBe('')
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, caseEdited.id)).get()?.instructions).toBe('')
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, zhEdited.id)).get()?.instructions).toBe('')

    // Everything without CS branding (or not an assistant role) is left untouched.
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, custom.id)).get()?.instructions).toBe(
      'Write code for me.'
    )
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, blank.id)).get()?.instructions).toBe('')
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, whitespace.id)).get()?.instructions).toBe(' \n')
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, noRole.id)).get()?.instructions).toBe(
      stock.instructions['en-US']
    )
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, support.id)).get()?.instructions).toBe(
      stock.instructions['en-US']
    )
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, doctor.id)).get()?.instructions).toBe(
      stock.instructions['en-US']
    )
    expect(dbh.db.select().from(agentTable).where(eq(agentTable.id, deleted.id)).get()?.instructions).toBe(
      stock.instructions['en-US']
    )
  })

  it('journals the upgrade so later user choices survive subsequent startups', () => {
    const agent = insertAgent()
    const runner = new SeedRunner(dbh.db)
    runner.runAll(upgradeSeeders)
    expect(dbh.db.select().from(agentTable).get()?.instructions).toBe('')

    dbh.db
      .update(agentTable)
      .set({ instructions: stock.instructions['en-US'] })
      .where(eq(agentTable.id, agent.id))
      .run()
    runner.runAll(upgradeSeeders)

    expect(dbh.db.select().from(agentTable).get()?.instructions).toBe(stock.instructions['en-US'])
  })

  it('can safely retry without creating agents or overwriting a later customization', () => {
    for (const seeder of upgradeSeeders) seeder.run(dbh.db)
    expect(dbh.db.select().from(agentTable).all()).toEqual([])

    const agent = insertAgent()
    for (const seeder of upgradeSeeders) seeder.run(dbh.db)
    expect(dbh.db.select().from(agentTable).get()?.instructions).toBe('')
    for (const seeder of upgradeSeeders) seeder.run(dbh.db)
    expect(dbh.db.select().from(agentTable).get()?.instructions).toBe('')

    dbh.db.update(agentTable).set({ instructions: 'My new instructions' }).where(eq(agentTable.id, agent.id)).run()
    for (const seeder of upgradeSeeders) seeder.run(dbh.db)
    expect(dbh.db.select().from(agentTable).get()?.instructions).toBe('My new instructions')
  })
})
