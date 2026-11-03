import { application } from '@application'
import type { lockRequestSchemas } from '@shared/ipc/schemas/lock'
import type { IpcHandlersFor } from '@shared/ipc/types'

export const lockHandlers: IpcHandlersFor<typeof lockRequestSchemas> = {
  'lock.status.get': async () => application.get('LockConfigService').getStatus(),
  'lock.password.set': async ({ password }) => application.get('LockConfigService').setPassword(password),
  'lock.password.update': async ({ currentPassword, newPassword }) =>
    application.get('LockConfigService').updatePassword(currentPassword, newPassword),
  'lock.password.disable': async ({ currentPassword }) => application.get('LockConfigService').disable(currentPassword),
  'lock.unlock': async ({ password, bypassForSevenDays }) =>
    application.get('LockConfigService').verify(password, bypassForSevenDays)
}
