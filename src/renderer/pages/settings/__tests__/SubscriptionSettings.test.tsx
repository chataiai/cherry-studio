import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SubscriptionSettings } from '../SubscriptionSettings'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))

const renderSettings = () => render(<SubscriptionSettings />)

afterEach(() => {
  vi.clearAllMocks()
})

describe('SubscriptionSettings', () => {
  it('renders the static internal-edition hint without any account or plan lookup', () => {
    renderSettings()

    expect(screen.getByRole('heading', { name: 'settings.subscription.title' })).toBeInTheDocument()
    expect(screen.getByText('settings.subscription.internal_edition_hint')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })
})
