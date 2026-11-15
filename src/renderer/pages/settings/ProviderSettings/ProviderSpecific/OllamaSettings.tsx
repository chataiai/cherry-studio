import type { FC } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@cherrystudio/ui'
import { loggerService } from '@logger'
import { useProvider } from '@renderer/hooks/useProvider'
import { toast } from '@renderer/services/toast'

import {
  ProviderHelpText,
  ProviderHelpTextRow,
  ProviderSettingsSubtitle
} from '../primitives/ProviderSettingsPrimitives'

const logger = loggerService.withContext('OllamaSettings')

const DEFAULT_OLLAMA_HOST = 'http://localhost:11434'
const DETECT_TIMEOUT_MS = 5000

interface Props {
  providerId: string
}

/**
 * Ollama provider panel — shows the resolved local endpoint and probes the running
 * service (`GET /api/tags`) so users can confirm Ollama is reachable before adding models.
 */
const OllamaSettings: FC<Props> = ({ providerId }) => {
  const { provider } = useProvider(providerId)
  const { t } = useTranslation()
  const [detecting, setDetecting] = useState(false)

  const configuredHost = Object.values(provider?.endpointConfigs ?? {}).find((config) => config?.baseUrl)?.baseUrl
  const baseUrl = (configuredHost?.trim() || DEFAULT_OLLAMA_HOST).replace(/\/+$/, '')

  const detect = async () => {
    setDetecting(true)
    try {
      const response = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(DETECT_TIMEOUT_MS) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = (await response.json()) as { models?: Array<{ name?: string }> }
      toast.success(t('settings.provider.ollama.detect_success', { n: data.models?.length ?? 0 }))
    } catch (error) {
      logger.warn('Failed to detect local Ollama service', error as Error)
      toast.error(t('settings.provider.ollama.detect_failed', { url: baseUrl }))
    } finally {
      setDetecting(false)
    }
  }

  return (
    <div>
      <ProviderSettingsSubtitle className="mb-1">
        {t('settings.provider.ollama.service_title')}
      </ProviderSettingsSubtitle>
      <div className="flex items-center justify-between gap-3">
        <code className="min-w-0 truncate text-muted-foreground text-xs">{baseUrl}</code>
        <Button variant="outline" size="sm" disabled={detecting} onClick={() => void detect()}>
          {t(detecting ? 'settings.provider.ollama.detecting' : 'settings.provider.ollama.detect')}
        </Button>
      </div>
      <ProviderHelpTextRow>
        <ProviderHelpText>{t('settings.provider.ollama.description')}</ProviderHelpText>
      </ProviderHelpTextRow>
    </div>
  )
}

export default OllamaSettings
