import * as z from 'zod'

import { defineRoute } from '../define'

/**
 * Local startup lock ("启动密码").
 *
 * Everything here is strictly on-device: the password never leaves the machine,
 * only a salted scrypt hash is persisted, and the 7-day bypass is a local
 * timestamp. There is no network call and no account concept.
 */
const lockStatusSchema = z.object({
  enabled: z.boolean(),
  bypassUntil: z.number().int().positive().nullable()
})

const unlockResultSchema = z.object({
  ok: z.boolean(),
  bypassUntil: z.number().int().positive().nullable()
})

export const lockRequestSchemas = {
  'lock.status.get': defineRoute({
    input: z.void(),
    output: lockStatusSchema
  }),
  'lock.password.set': defineRoute({
    input: z.object({ password: z.string().min(4).max(128) }),
    output: z.void()
  }),
  'lock.password.update': defineRoute({
    input: z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(4).max(128) }),
    output: z.void()
  }),
  'lock.password.disable': defineRoute({
    input: z.object({ currentPassword: z.string().min(1) }),
    output: z.void()
  }),
  'lock.bypass.clear': defineRoute({
    input: z.void(),
    output: lockStatusSchema
  }),
  'lock.unlock': defineRoute({
    input: z.object({ password: z.string().min(1), bypassForSevenDays: z.boolean() }),
    output: unlockResultSchema
  })
}
