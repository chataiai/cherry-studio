import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import { loggerService } from '@logger'
import { CHERRY_HOME } from '@main/core/paths/constants'
import { IpcError } from '@shared/ipc/errors/IpcError'

const logger = loggerService.withContext('LockConfigService')

/**
 * Dedicated file (not a preference / boot-config key) so a locked-out user can
 * reset the app by deleting exactly one file in the data directory.
 */
export const LOCK_CONFIG_PATH = path.join(CHERRY_HOME, 'lock-config.json')

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
const KEY_LENGTH = 64
const SALT_LENGTH = 16

interface StoredLockConfig {
  version: 1
  /** Hex-encoded scrypt salt. The plaintext password is never persisted. */
  salt: string
  /** Hex-encoded scrypt(password, salt). */
  hash: string
  /**
   * Epoch ms until which this machine is exempt ("7 天内免密登录本机").
   * Written by a successful unlock with the checkbox on; cleared when the
   * password is changed or disabled.
   */
  bypassUntil: number | null
}

export interface LockStatus {
  enabled: boolean
  bypassUntil: number | null
}

function hashPassword(password: string, saltHex: string): Buffer {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), KEY_LENGTH)
}

function createStoredConfig(password: string): StoredLockConfig {
  const salt = crypto.randomBytes(SALT_LENGTH).toString('hex')
  return {
    version: 1,
    salt,
    hash: hashPassword(password, salt).toString('hex'),
    bypassUntil: null
  }
}

function matches(config: StoredLockConfig, password: string): boolean {
  const expected = Buffer.from(config.hash, 'hex')
  const actual = hashPassword(password, config.salt)
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}

function normalizeBypassUntil(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null
  if (typeof value === 'string' && value.trim() !== '') {
    const numeric = Number(value)
    if (Number.isFinite(numeric) && numeric > 0) return numeric
    const timestamp = Date.parse(value)
    if (!Number.isNaN(timestamp) && timestamp > 0) return timestamp
  }
  return null
}

export class LockConfigService {
  private read(): StoredLockConfig | null {
    try {
      if (!fs.existsSync(LOCK_CONFIG_PATH)) return null
      const parsed = JSON.parse(fs.readFileSync(LOCK_CONFIG_PATH, 'utf8')) as Partial<StoredLockConfig> & {
        /** Legacy snake_case key written by early local builds / manual edits. */
        bypass_until?: unknown
      }
      if (
        parsed.version !== 1 ||
        typeof parsed.salt !== 'string' ||
        typeof parsed.hash !== 'string' ||
        parsed.salt.length === 0 ||
        parsed.hash.length === 0
      ) {
        logger.warn('Ignoring malformed lock config')
        return null
      }

      const config: StoredLockConfig = {
        version: 1,
        salt: parsed.salt,
        hash: parsed.hash,
        bypassUntil: normalizeBypassUntil(parsed.bypassUntil ?? parsed.bypass_until)
      }

      // One-time migration: collapse legacy spellings into the single field the
      // startup gate and the settings page both read.
      if (parsed.bypassUntil !== config.bypassUntil || parsed.bypass_until !== undefined) {
        this.write(config)
      }

      return config
    } catch (error) {
      logger.warn('Failed to read lock config', error as Error)
      return null
    }
  }

  private write(config: StoredLockConfig | null): void {
    try {
      if (!config) {
        fs.rmSync(LOCK_CONFIG_PATH, { force: true })
        return
      }
      fs.mkdirSync(path.dirname(LOCK_CONFIG_PATH), { recursive: true })
      const tempPath = `${LOCK_CONFIG_PATH}.tmp`
      fs.writeFileSync(tempPath, JSON.stringify(config, null, 2), { encoding: 'utf8', mode: 0o600 })
      fs.renameSync(tempPath, LOCK_CONFIG_PATH)
    } catch (error) {
      logger.error('Failed to write lock config', error as Error)
      throw error
    }
  }

  getStatus(): LockStatus {
    const config = this.read()
    if (!config) return { enabled: false, bypassUntil: null }

    const bypassUntil = config.bypassUntil && config.bypassUntil > Date.now() ? config.bypassUntil : null
    if (config.bypassUntil && !bypassUntil) {
      // Expired bypass: drop the stale timestamp so the next launch re-locks cleanly.
      this.write({ ...config, bypassUntil: null })
    }
    return { enabled: true, bypassUntil }
  }

  /** Enable the lock (or overwrite an existing password) without a current-password check. */
  setPassword(password: string): void {
    this.write(createStoredConfig(password))
  }

  updatePassword(currentPassword: string, newPassword: string): void {
    const config = this.read()
    if (!config) throw new IpcError('LOCK_DISABLED', 'No startup password is configured')
    if (!matches(config, currentPassword)) {
      throw new IpcError('LOCK_PASSWORD_MISMATCH', 'The current password is incorrect')
    }
    // Rotating the password invalidates any bypass granted under the old one.
    this.write(createStoredConfig(newPassword))
  }

  disable(currentPassword: string): void {
    const config = this.read()
    if (!config) return
    if (!matches(config, currentPassword)) {
      throw new IpcError('LOCK_PASSWORD_MISMATCH', 'The current password is incorrect')
    }
    this.write(null)
  }

  /**
   * Drop an active 7-day bypass while keeping the password hash untouched.
   * Never requires the password: this only removes convenience, it cannot
   * grant access or extend the bypass.
   */
  clearBypass(): LockStatus {
    const config = this.read()
    if (!config) return { enabled: false, bypassUntil: null }
    if (config.bypassUntil !== null) {
      this.write({ ...config, bypassUntil: null })
    }
    return { enabled: true, bypassUntil: null }
  }

  /**
   * Verify an unlock attempt. A wrong password is a normal result (`ok: false`),
   * never an error — the lock screen renders its own shake + message.
   */
  verify(password: string, bypassForSevenDays: boolean): { ok: boolean; bypassUntil: number | null } {
    const config = this.read()
    if (!config) return { ok: true, bypassUntil: null }
    if (!matches(config, password)) return { ok: false, bypassUntil: null }

    const bypassUntil = bypassForSevenDays ? Date.now() + SEVEN_DAYS_MS : null
    this.write({ ...config, bypassUntil })
    return { ok: true, bypassUntil }
  }
}

/**
 * Direct-import singleton (no long-lived resources, no lifecycle side effects).
 * Deliberately NOT registered in serviceRegistry: the lifecycle system would
 * call `_doAllReady()` on it, which only BaseService subclasses implement.
 */
export const lockConfigService = new LockConfigService()
