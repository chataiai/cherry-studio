import type { FC } from 'react'

interface CherryInOauthProps {
  providerId: string
}

/**
 * Internal edition: the upstream CherryIn OAuth / top-up card is hidden
 * (provider ID itself is still preserved in the presets, but the visual
 * surface that linked to upstream URLs was removed in v1.1 cleanup).
 * The component returns null defensively so any accidental caller stays
 * safe — providerSpecificSettingsRegistry no longer wires it up.
 */
const CherryInOauth: FC<CherryInOauthProps> = () => null

export default CherryInOauth
