/**
 * Internal edition: the upstream "Cherry Studio App" mobile download feed is
 * not wired up. The component returns null so all its callers (device
 * connections settings) hide the download section automatically.
 */
export function MobileAppDownload() {
  return null
}
