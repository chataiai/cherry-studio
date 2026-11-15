import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button, Input } from '@cherrystudio/ui'
import {
  SettingDescription,
  SettingDivider,
  SettingGroup,
  SettingRow,
  SettingRowTitle,
  SettingTitle
} from '@renderer/components/SettingsPrimitives'
import { ipcApi } from '@renderer/ipc'
import { toast } from '@renderer/services/toast'
import type { ThemeMode } from '@shared/data/preference/preferenceTypes'
import { IpcError } from '@shared/ipc/errors/IpcError'

type LockStatus = { enabled: boolean; bypassUntil: number | null }
type FormMode = 'set' | 'update' | 'disable'

const MIN_PASSWORD_LENGTH = 4

interface StartupPasswordSettingsProps {
  theme?: ThemeMode
}

/**
 * "启动密码" block. The password itself never leaves this component's input
 * state — only a salted hash crosses IPC into the main-process lock file.
 */
export function StartupPasswordSettings({ theme }: StartupPasswordSettingsProps) {
  const { t } = useTranslation()
  const [status, setStatus] = useState<LockStatus | null>(null)
  const [mode, setMode] = useState<FormMode | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [clearingBypass, setClearingBypass] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setStatus(await ipcApi.request('lock.status.get'))
    } catch {
      setStatus({ enabled: false, bypassUntil: null })
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const resetForm = () => {
    setMode(null)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setError(null)
  }

  const openMode = (next: FormMode) => {
    resetForm()
    setMode(next)
  }

  const passwordProblem = (): string | null => {
    if (mode === 'disable') return currentPassword ? null : t('settings.general.lock.current_required')
    if (newPassword.length < MIN_PASSWORD_LENGTH) return t('settings.general.lock.password_too_short')
    if (newPassword !== confirmPassword) return t('settings.general.lock.password_confirm_mismatch')
    return null
  }

  const submit = async () => {
    if (!mode || busy) return
    const problem = passwordProblem()
    if (problem) {
      setError(problem)
      return
    }

    setBusy(true)
    setError(null)
    try {
      if (mode === 'set') {
        await ipcApi.request('lock.password.set', { password: newPassword })
        toast.success(t('settings.general.lock.enabled_toast'))
      } else if (mode === 'update') {
        await ipcApi.request('lock.password.update', { currentPassword, newPassword })
        toast.success(t('settings.general.lock.updated_toast'))
      } else {
        await ipcApi.request('lock.password.disable', { currentPassword })
        toast.success(t('settings.general.lock.disabled_toast'))
      }
      resetForm()
      await refresh()
    } catch (caught) {
      setError(
        caught instanceof IpcError && caught.code === 'LOCK_PASSWORD_MISMATCH'
          ? t('settings.general.lock.current_mismatch')
          : t('settings.general.lock.failed')
      )
    } finally {
      setBusy(false)
    }
  }

  const enabled = status?.enabled === true
  // Read the effective value, not the raw field: an expired timestamp must not
  // be presented as an active bypass in the settings page.
  const bypassUntil = status?.bypassUntil && status.bypassUntil > Date.now() ? status.bypassUntil : null
  const bypassTime =
    bypassUntil === null
      ? ''
      : new Date(bypassUntil).toLocaleString(undefined, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        })

  const cancelBypass = async () => {
    if (clearingBypass) return
    setClearingBypass(true)
    setError(null)
    try {
      setStatus(await ipcApi.request('lock.bypass.clear'))
      toast.success(t('settings.general.lock.bypass_cancelled'))
    } catch {
      setError(t('settings.general.lock.failed'))
    } finally {
      setClearingBypass(false)
    }
  }

  return (
    <SettingGroup theme={theme}>
      <SettingTitle>{t('settings.general.lock.title')}</SettingTitle>
      <SettingDescription>{t('settings.general.lock.description')}</SettingDescription>
      <SettingDivider />
      <SettingRow id="setting-general-startup-password" className="scroll-mt-6">
        <SettingRowTitle>
          {t(enabled ? 'settings.general.lock.status_enabled' : 'settings.general.lock.status_disabled')}
        </SettingRowTitle>
        <div className="flex shrink-0 items-center gap-2">
          {enabled ? (
            <>
              <Button size="sm" variant="outline" onClick={() => openMode('update')}>
                {t('settings.general.lock.update')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => openMode('disable')}>
                {t('settings.general.lock.disable')}
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => openMode('set')}>
              {t('settings.general.lock.set')}
            </Button>
          )}
        </div>
      </SettingRow>
      {enabled && (
        <>
          <SettingDivider />
          <SettingRow id="setting-general-startup-password-bypass" className="scroll-mt-6">
            <SettingRowTitle>
              {bypassUntil
                ? t('settings.general.lock.bypass_until', { time: bypassTime })
                : t('settings.general.lock.no_bypass')}
            </SettingRowTitle>
            {bypassUntil && (
              <Button size="sm" variant="outline" disabled={clearingBypass} onClick={() => void cancelBypass()}>
                {t('settings.general.lock.cancel_bypass')}
              </Button>
            )}
          </SettingRow>
          {bypassUntil && <SettingDescription>{t('settings.general.lock.bypass_note')}</SettingDescription>}
        </>
      )}
      {mode && (
        <>
          <SettingDivider />
          <div className="flex flex-col gap-2 py-2">
            {mode !== 'set' && (
              <Input
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={currentPassword}
                disabled={busy}
                aria-label={t('settings.general.lock.current_placeholder')}
                placeholder={t('settings.general.lock.current_placeholder')}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            )}
            {mode !== 'disable' && (
              <>
                <Input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={newPassword}
                  disabled={busy}
                  aria-label={t('settings.general.lock.new_placeholder')}
                  placeholder={t('settings.general.lock.new_placeholder')}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
                <Input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={confirmPassword}
                  disabled={busy}
                  aria-label={t('settings.general.lock.confirm_placeholder')}
                  placeholder={t('settings.general.lock.confirm_placeholder')}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </>
            )}
            {error && (
              <p role="alert" className="m-0 text-destructive text-xs">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" disabled={busy} onClick={resetForm}>
                {t('common.cancel')}
              </Button>
              <Button size="sm" disabled={busy} onClick={() => void submit()}>
                {t('common.confirm')}
              </Button>
            </div>
          </div>
        </>
      )}
    </SettingGroup>
  )
}
