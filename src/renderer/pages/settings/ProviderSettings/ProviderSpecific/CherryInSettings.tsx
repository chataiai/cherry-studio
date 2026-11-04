import type { FC } from 'react'
import { useMemo } from 'react'

import { useProvider } from '@renderer/hooks/useProvider'

interface CherryInSettingsProps {
  providerId: string
}

/**
 * Internal edition: CherryIn is retained as a provider ID but the upstream
 * "accelerated / international" line switcher is hidden from the UI. We show
 * the current resolved hostname as read-only text so advanced users can still
 * verify the effective endpoint.
 */
const CherryInSettings: FC<CherryInSettingsProps> = ({ providerId }) => {
  const { provider } = useProvider(providerId)

  const currentHost = useMemo(() => {
    if (!provider?.endpointConfigs) return ''
    const firstConfig = Object.values(provider.endpointConfigs)[0]
    const firstUrl = firstConfig?.baseUrl
    if (!firstUrl) return ''
    try {
      return new URL(firstUrl).hostname
    } catch {
      return ''
    }
  }, [provider?.endpointConfigs])

  return (
    <span className="block min-h-[1.25em] min-w-0 flex-1 truncate bg-transparent py-0 font-mono tabular-nums text-muted-foreground">
      {currentHost}
    </span>
  )
}

export default CherryInSettings
