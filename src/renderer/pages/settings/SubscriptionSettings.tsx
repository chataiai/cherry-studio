import { useTranslation } from 'react-i18next'

/**
 * Internal edition: model usage is billed by the user's own API provider, so the
 * settings page only explains where to look. No Cherry account session, no plan
 * fetch, no edition branch — this panel is static for every build.
 */
export function SubscriptionSettings() {
  const { t } = useTranslation()

  return (
    <div className="space-y-4" id="setting-profile-subscription">
      <h3 className="text-[15px] font-semibold">{t('settings.subscription.title')}</h3>
      <div className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
        {t('settings.subscription.internal_edition_hint')}
      </div>
    </div>
  )
}
