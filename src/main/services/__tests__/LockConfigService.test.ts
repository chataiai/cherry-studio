import fs from 'node:fs'

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const { testHome } = vi.hoisted(() => ({
  testHome: `${process.env.TEMP ?? process.cwd()}\\skinbuddy-lock-test-${Date.now()}`
}))

vi.mock('@main/core/paths/constants', () => ({ CHERRY_HOME: testHome }))
vi.mock('@logger', () => ({
  loggerService: { withContext: () => ({ warn: vi.fn(), error: vi.fn(), info: vi.fn() }) }
}))

import { LockConfigService, LOCK_CONFIG_PATH } from '../LockConfigService'

beforeAll(() => {
  fs.mkdirSync(testHome, { recursive: true })
})

beforeEach(() => {
  fs.rmSync(LOCK_CONFIG_PATH, { force: true })
})

describe('LockConfigService', () => {
  it('stays completely silent when no lock config exists', () => {
    const service = new LockConfigService()

    expect(service.getStatus()).toEqual({ enabled: false, bypassUntil: null })
    expect(service.verify('anything', false)).toEqual({ ok: true, bypassUntil: null })
    expect(fs.existsSync(LOCK_CONFIG_PATH)).toBe(false)
  })

  it('persists only a salted hash, never the plaintext password', () => {
    const service = new LockConfigService()
    service.setPassword('my-secret')

    const stored = fs.readFileSync(LOCK_CONFIG_PATH, 'utf8')
    const config = JSON.parse(stored) as { salt: string; hash: string }
    expect(stored).not.toContain('my-secret')
    expect(config.salt).toMatch(/^[0-9a-f]{32}$/)
    expect(config.hash).toMatch(/^[0-9a-f]{128}$/)
    expect(service.getStatus()).toEqual({ enabled: true, bypassUntil: null })
  })

  it('accepts the right password and rejects a wrong one', () => {
    const service = new LockConfigService()
    service.setPassword('my-secret')

    expect(service.verify('wrong', false)).toEqual({ ok: false, bypassUntil: null })
    expect(service.verify('my-secret', false)).toEqual({ ok: true, bypassUntil: null })
  })

  it('records a seven-day bypass and expires it once the timestamp passes', () => {
    const service = new LockConfigService()
    service.setPassword('my-secret')

    const result = service.verify('my-secret', true)
    expect(result.ok).toBe(true)
    expect(result.bypassUntil).toBeGreaterThan(Date.now() + 6 * 24 * 60 * 60 * 1000)
    expect(service.getStatus().bypassUntil).toBe(result.bypassUntil)

    const config = JSON.parse(fs.readFileSync(LOCK_CONFIG_PATH, 'utf8'))
    fs.writeFileSync(LOCK_CONFIG_PATH, JSON.stringify({ ...config, bypassUntil: Date.now() - 1000 }))
    expect(service.getStatus()).toEqual({ enabled: true, bypassUntil: null })
  })

  it('requires the current password to update or disable the lock', () => {
    const service = new LockConfigService()
    service.setPassword('old-secret')

    expect(() => service.updatePassword('wrong', 'new-secret')).toThrowError(/current password/i)
    service.updatePassword('old-secret', 'new-secret')
    expect(service.verify('new-secret', false).ok).toBe(true)
    expect(service.verify('old-secret', false).ok).toBe(false)

    expect(() => service.disable('wrong')).toThrowError(/current password/i)
    service.disable('new-secret')
    expect(service.getStatus()).toEqual({ enabled: false, bypassUntil: null })
    expect(fs.existsSync(LOCK_CONFIG_PATH)).toBe(false)
  })

  it('clears an active bypass without touching the password hash', () => {
    const service = new LockConfigService()
    service.setPassword('my-secret')
    const granted = service.verify('my-secret', true)
    expect(granted.bypassUntil).not.toBeNull()
    const before = fs.readFileSync(LOCK_CONFIG_PATH, 'utf8')

    expect(service.clearBypass()).toEqual({ enabled: true, bypassUntil: null })
    expect(service.getStatus()).toEqual({ enabled: true, bypassUntil: null })

    const after = JSON.parse(fs.readFileSync(LOCK_CONFIG_PATH, 'utf8')) as { salt: string; hash: string }
    const original = JSON.parse(before) as { salt: string; hash: string }
    expect(after.salt).toBe(original.salt)
    expect(after.hash).toBe(original.hash)
    // The password still works, so cancelling the bypass never weakens the lock.
    expect(service.verify('my-secret', false).ok).toBe(true)
    expect(service.verify('wrong', false).ok).toBe(false)
  })

  it('migrates a legacy snake_case bypass value into bypassUntil', () => {
    const service = new LockConfigService()
    service.setPassword('my-secret')

    const config = JSON.parse(fs.readFileSync(LOCK_CONFIG_PATH, 'utf8')) as Record<string, unknown>
    delete config.bypassUntil
    const legacyUntil = Date.now() + 60 * 60 * 1000
    fs.writeFileSync(LOCK_CONFIG_PATH, JSON.stringify({ ...config, bypass_until: legacyUntil }))

    expect(service.getStatus()).toEqual({ enabled: true, bypassUntil: legacyUntil })
    const migrated = JSON.parse(fs.readFileSync(LOCK_CONFIG_PATH, 'utf8')) as Record<string, unknown>
    expect(migrated.bypassUntil).toBe(legacyUntil)
    expect('bypass_until' in migrated).toBe(false)
  })
})
