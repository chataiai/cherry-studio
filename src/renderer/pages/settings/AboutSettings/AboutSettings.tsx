import { useLocation, useNavigate, useSearch } from '@tanstack/react-router'
import { Bug } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge, Button, CircularProgress, Divider, IndicatorLight, Scrollbar } from '@cherrystudio/ui'
import AppLogo from '@renderer/assets/images/logo.png'
import { DoctorPopup } from '@renderer/components/doctor'
import LogoAvatar from '@renderer/components/icons/LogoAvatar'
import {
  SettingGroup,
  SettingRow,
  SettingRowTitle,
  SettingsContentColumn
} from '@renderer/components/SettingsPrimitives'
import { UpgradeReleaseNotes } from '@renderer/components/UpgradeReleaseNotes'
import { useAppUpdateState } from '@renderer/hooks/useAppUpdateState'
import { useTheme } from '@renderer/hooks/useTheme'
import { ipcApi } from '@renderer/ipc'
import { DOCTOR_OPEN_QUERY_PARAM, type DoctorPanel } from '@shared/utils/doctor'

const AboutSettings: FC = () => {
  const [version, setVersion] = useState('')
  const { t } = useTranslation()
  const { theme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as Partial<Record<typeof DOCTOR_OPEN_QUERY_PARAM, DoctorPanel>>
  const consumedDoctorPanelRef = useRef<DoctorPanel | undefined>(undefined)

  const { appUpdateState } = useAppUpdateState()

  useEffect(() => {
    const initialPanel = search[DOCTOR_OPEN_QUERY_PARAM]
    if (!initialPanel) {
      consumedDoctorPanelRef.current = undefined
      return
    }
    if (consumedDoctorPanelRef.current === initialPanel) return
    consumedDoctorPanelRef.current = initialPanel

    void navigate({
      to: location.pathname,
      search: (previous: Record<string, unknown>) => {
        const remaining = { ...previous }
        delete remaining[DOCTOR_OPEN_QUERY_PARAM]
        return remaining
      },
      replace: true
    })
    void DoctorPopup.show({ initialPanel })
  }, [location.pathname, navigate, search])

  const debug = async () => {
    await ipcApi.request('system.toggle_dev_tools')
  }

  useEffect(() => {
    void (async () => {
      const appInfo = await ipcApi.request('app.get_info')
      setVersion(appInfo.version)
    })()
  }, [])

  return (
    <SettingsContentColumn theme={theme}>
      <SettingGroup theme={theme}>
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="relative">
              <span aria-hidden="true">
                {appUpdateState.downloading && appUpdateState.downloadProgress > 0 && (
                  <div className="pointer-events-none absolute -top-0.5 -left-0.5">
                    <CircularProgress
                      value={appUpdateState.downloadProgress}
                      size={76}
                      strokeWidth={4}
                      shape="square"
                      className="stroke-transparent"
                      progressClassName="stroke-[#67ad5b]"
                    />
                  </div>
                )}
                <LogoAvatar logo={AppLogo} size={72} className="rounded-full" alt="" />
              </span>
            </div>

            <div className="flex min-h-18 flex-col items-start justify-center">
              <div className="mb-1 text-lg font-bold text-foreground">SkinBuddy Studio</div>
              <div className="text-muted-foreground text-sm">{t('settings.about.description')}</div>
              <div className="mt-1.5">
                <Badge className="rounded-md border-primary/20 bg-primary/10 px-1.5 py-0 text-[11px] leading-4 text-primary">
                  v{version}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end">
            <span className="text-muted-foreground text-sm">内部版本，更新由管理员分发</span>
          </div>
        </div>
      </SettingGroup>

      <SettingGroup theme={theme}>
        <SettingRow className="gap-3">
          <SettingRowTitle>版本信息（只读）</SettingRowTitle>
          <span className="text-muted-foreground text-sm">FileVersion {version || '—'}</span>
        </SettingRow>
        <Divider className="my-3" />
        <div className="text-muted-foreground text-xs leading-relaxed">
          本机验证轮次：不刷新 latest.yml、不出安装包，也不触发更新检查；版本号与打包配置保持不变。
        </div>
      </SettingGroup>

      {appUpdateState.info && appUpdateState.available && (
        <SettingGroup theme={theme}>
          <SettingRow className="gap-3">
            <SettingRowTitle className="gap-2.5">
              {t('settings.about.updateAvailable', { version: appUpdateState.info.version })}
              <IndicatorLight color="var(--success)" />
            </SettingRowTitle>
          </SettingRow>
          <Divider className="my-3" />
          <Scrollbar className="max-h-96 overflow-x-hidden pr-2">
            <UpgradeReleaseNotes releaseInfo={appUpdateState.info} />
          </Scrollbar>
        </SettingGroup>
      )}

      <SettingGroup theme={theme}>
        <AboutActionRow
          id="setting-about-debug-tools"
          icon={<Bug className="size-4.5" />}
          title={t('settings.about.debug.title')}
          actionLabel={t('settings.about.debug.open')}
          onAction={debug}
        />
      </SettingGroup>
    </SettingsContentColumn>
  )
}

function AboutActionRow({
  actionLabel,
  icon,
  id,
  onAction,
  title
}: {
  actionLabel: ReactNode
  icon: ReactNode
  id?: string
  onAction: () => void | Promise<void>
  title: string
}) {
  return (
    <SettingRow id={id} className={id ? 'scroll-mt-6 gap-3' : 'gap-3'}>
      <SettingRowTitle className="gap-2.5">
        {icon}
        {title}
      </SettingRowTitle>
      <Button size="sm" onClick={() => void onAction()} variant="outline">
        {actionLabel}
      </Button>
    </SettingRow>
  )
}

export default AboutSettings
