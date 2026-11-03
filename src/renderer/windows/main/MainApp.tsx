import { lazy, Suspense, useEffect, useMemo, useState } from 'react'

import { usePreference } from '@data/hooks/usePreference'
import { loggerService } from '@logger'
import AppLogo from '@renderer/assets/images/logo.png'
import {
  CORE_SIDEBAR_SHORTCUT_PROVIDERS,
  SidebarShortcutRegistry,
  SidebarShortcutRegistryProvider
} from '@renderer/components/app/sidebarShortcuts'
import { CodeStyleProvider } from '@renderer/components/CodeStyleProvider'
import { CommandContextKeyProvider, CommandProvider } from '@renderer/components/command'
import { ConversationNotificationRuntime } from '@renderer/components/ConversationNotificationRuntime'
import { DictationShortcutHost } from '@renderer/components/DictationShortcutHost'
import { ErrorBoundary } from '@renderer/components/ErrorBoundary'
import { FileEditSessionProvider } from '@renderer/components/FileEditSessionProvider'
import { AppShell } from '@renderer/components/layout/AppShell'
import { TabsProvider } from '@renderer/components/layout/TabsProvider'
import { MandatoryGateProvider } from '@renderer/components/MandatoryGateProvider'
import { McpInteractionHost } from '@renderer/components/McpInteractionHost'
import { PopupHost } from '@renderer/components/PopupHost'
import { ThemeProvider } from '@renderer/components/ThemeProvider'
import ToastHost from '@renderer/components/ToastHost'
import { VoicePlaybackHost } from '@renderer/components/VoicePlaybackHost'
import { WindowFatalFallback } from '@renderer/components/WindowFatalFallback'
import { useMainWindowNavigation } from '@renderer/hooks/tab'
import { useAutoReadPreferenceSync } from '@renderer/hooks/useAutoReadPreferenceSync'
import { useIsPrivacyUpdateRequired } from '@renderer/hooks/useIsPrivacyUpdateRequired'
import { useStorageMonitorNotification } from '@renderer/hooks/useStorageMonitorNotification'
import { useWindowRuntime } from '@renderer/hooks/useWindowRuntime'
import { ipcApi } from '@renderer/ipc'
import { registerImageModeChooser } from '@renderer/services/imageExportModeChooser'
import { getSidebarDefaultLandingUrl } from '@renderer/utils/sidebar'
import { WindowFileEditRecovery } from '@renderer/windows/WindowFileEditRecovery'
import type { Tab } from '@shared/data/cache/cacheValueTypes'
import type { OutputFor } from '@shared/ipc/types'

import { useAppUpdateHandler } from './hooks/useAppUpdateHandler'
import { useAutoBackupEvents } from './hooks/useAutoBackupEvents'
import { useTopicNamingErrorNotification } from './hooks/useTopicNamingErrorNotification'
import { LockScreen } from './lock/LockScreen'
import { PrivacyPolicyUpdateGate } from './privacy/PrivacyPolicyUpdateGate'

type LockStatus = OutputFor<'lock.status.get'>

const isBypassActive = (status: LockStatus): boolean => status.bypassUntil !== null && status.bypassUntil > Date.now()

const logger = loggerService.withContext('MainApp')
const OnboardingPage = lazy(() => import('./onboarding/OnboardingPage'))

// MainWindowRuntime removes the HTML boot spinner as soon as it mounts, so a suspended first-run
// screen needs its own stand-in or the window goes blank. Mirrors main/index.html's `#spinner`.
function BootFallback(): React.ReactElement {
  return (
    <div className="fixed inset-0 flex items-center justify-center">
      <img src={AppLogo} alt="" className="w-25 rounded-full" />
    </div>
  )
}
// Behavior leaf inside the providers: the shared window runtime plus the main-only
// concerns, then the popup/toast hosts. It sits inside the providers but outside every
// TabRouter/<Activity>, so these window-scoped subscriptions and DOM sync are never
// torn down when a background tab hides.
//
// useAppUpdateHandler / useAutoBackupEvents / useStorageMonitorNotification / useTopicNamingErrorNotification are
// intentionally main-only (update events only reach the main window; the storage warning and
// topic-naming-failed toast must not duplicate across windows) and intentionally React hooks:
// they depend on React-visible
// cache/toast state and manage their own effect cleanup, and the renderer has no
// service lifecycle container, so a service would only add manual start/stop.
//
// Headless: it runs hooks and renders nothing. The popup/toast hosts are explicit
// siblings in the App JSX below, so a window's host composition is visible there.
function MainWindowRuntime(): null {
  useWindowRuntime()
  useAutoReadPreferenceSync()
  useMainWindowNavigation()

  // Register the real (component-layer) image-mode popup behind the services seam.
  // subWindow registers the same effect (SubWindowApp) — detached tabs render the
  // same route tree and can export too; other windows never reach these exports.
  useEffect(() => {
    registerImageModeChooser((imageCount) =>
      import('@renderer/components/MarkdownImageExportPopup').then((m) => m.default.show({ imageCount }))
    )
  }, [])

  // Main-only: tear down the HTML boot spinner and end the `init` timer. Both are
  // paired with markup only main/index.html creates (`#spinner`, `console.time`), so
  // this must never run in another window.
  useEffect(() => {
    document.getElementById('spinner')?.remove()
    // Paired with `console.time('init')` in index.html's bootstrap script; a DevTools
    // timer for dev DX, not a production log — loggerService is not apt.
    // eslint-disable-next-line no-restricted-syntax
    console.timeEnd('init')
  }, [])

  useAppUpdateHandler()
  useAutoBackupEvents()
  useStorageMonitorNotification()
  useTopicNamingErrorNotification()

  return null
}

export function MainWindowContent(): React.ReactElement {
  const [providerSetupStatus] = usePreference('app.onboarding.provider_setup.status')
  const [lockStatus, setLockStatus] = useState<LockStatus | null>(null)
  // Session-only flag: a correct password must let the user in even when the
  // "7 days" box is unchecked (bypassUntil stays null in that case).
  const [unlockedThisSession, setUnlockedThisSession] = useState(false)
  const [sidebarShortcuts] = usePreference('ui.sidebar_shortcut')
  const [defaultPaintingProvider] = usePreference('feature.paintings.default_provider')
  const sidebarShortcutRegistry = useMemo(() => new SidebarShortcutRegistry(CORE_SIDEBAR_SHORTCUT_PROVIDERS), [])
  const privacyUpdateRequired = useIsPrivacyUpdateRequired()
  // Onboarding collects privacy consent itself, so the gate only owns the window afterwards.
  const privacyGateOpen = providerSetupStatus !== 'pending' && privacyUpdateRequired

  // Startup lock is purely local (main-process lock-config). It only runs once
  // onboarding is finished, so a first run still opens the welcome flow first.
  useEffect(() => {
    let cancelled = false
    ipcApi
      .request('lock.status.get')
      .then((status) => {
        if (!cancelled) setLockStatus(status)
      })
      .catch(() => {
        if (!cancelled) setLockStatus({ enabled: false, bypassUntil: null })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const onboardingPending = providerSetupStatus === 'pending'
  // Avoid flashing the app shell while the lock status is still in flight.
  const lockPending = !onboardingPending && lockStatus === null
  const lockRequired =
    !onboardingPending && !unlockedThisSession && lockStatus?.enabled === true && !isBypassActive(lockStatus)

  const initialDefaultTab = useMemo<Tab>(
    () => ({
      id: 'home',
      type: 'route',
      url: getSidebarDefaultLandingUrl(sidebarShortcuts, defaultPaintingProvider) || '/app/launchpad',
      title: '',
      lastAccessTime: Date.now(),
      isDormant: false
    }),
    [defaultPaintingProvider, sidebarShortcuts]
  )

  return (
    <TabsProvider initialDefaultTab={initialDefaultTab}>
      <SidebarShortcutRegistryProvider registry={sidebarShortcutRegistry}>
        <MandatoryGateProvider open={privacyGateOpen}>
          {onboardingPending ? (
            <Suspense fallback={<BootFallback />}>
              <OnboardingPage />
            </Suspense>
          ) : lockPending ? (
            <BootFallback />
          ) : lockRequired ? (
            <LockScreen
              onUnlocked={(bypassUntil) => {
                setUnlockedThisSession(true)
                setLockStatus({ enabled: true, bypassUntil })
              }}
            />
          ) : (
            <AppShell />
          )}
          <MainWindowRuntime />
          <ConversationNotificationRuntime />
          <McpInteractionHost />
          <PopupHost />
          <ToastHost />
          <WindowFileEditRecovery />
          <DictationShortcutHost />
          <VoicePlaybackHost />
          {providerSetupStatus === 'pending' ? null : <PrivacyPolicyUpdateGate />}
        </MandatoryGateProvider>
      </SidebarShortcutRegistryProvider>
    </TabsProvider>
  )
}

function MainApp(): React.ReactElement {
  logger.info('MainApp initialized')

  return (
    // The boundary must stay the ANCESTOR of every provider so a provider throwing
    // during render (e.g. reading preferences) falls back instead of white-screening.
    <ErrorBoundary fallbackComponent={WindowFatalFallback}>
      <ThemeProvider>
        <CodeStyleProvider>
          <FileEditSessionProvider>
            <CommandContextKeyProvider>
              <CommandProvider>
                <MainWindowContent />
              </CommandProvider>
            </CommandContextKeyProvider>
          </FileEditSessionProvider>
        </CodeStyleProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default MainApp
