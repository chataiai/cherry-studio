import { lockConfigService } from '@main/services/LockConfigService'
import type { lockRequestSchemas } from '@shared/ipc/schemas/lock'
import type { IpcHandlersFor } from '@shared/ipc/types'

export const lockHandlers: IpcHandlersFor<typeof lockRequestSchemas> = {
  'lock.status.get': async () => lockConfigService.getStatus(),
  'lock.password.set': async ({ password }) => lockConfigService.setPassword(password),
  'lock.password.update': async ({ currentPassword, newPassword }) =>
    lockConfigService.updatePassword(currentPassword, newPassword),
  'lock.password.disable': async ({ currentPassword }) => lockConfigService.disable(currentPassword),
  'lock.bypass.clear': async () => lockConfigService.clearBypass(),
  'lock.unlock': async ({ password, bypassForSevenDays }) => lockConfigService.verify(password, bypassForSevenDays)
}
