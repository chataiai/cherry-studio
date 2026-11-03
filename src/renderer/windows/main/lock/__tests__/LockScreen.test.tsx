import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LockScreen } from '../LockScreen'

const { ipcRequestMock } = vi.hoisted(() => ({ ipcRequestMock: vi.fn() }))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { time?: string }) => (options?.time ? `${key}:${options.time}` : key)
  })
}))

vi.mock('@renderer/ipc', () => ({
  ipcApi: { request: ipcRequestMock }
}))

beforeEach(() => {
  ipcRequestMock.mockReset()
})

describe('LockScreen', () => {
  it('rejects a wrong password with an alert and a shake, then unlocks on success', async () => {
    const onUnlocked = vi.fn()
    ipcRequestMock
      .mockResolvedValueOnce({ ok: false, bypassUntil: null })
      .mockResolvedValueOnce({ ok: true, bypassUntil: 123456 })
    const user = userEvent.setup()
    const { container } = render(<LockScreen onUnlocked={onUnlocked} />)

    await user.type(screen.getByLabelText('lock.password_placeholder'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'lock.enter' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('lock.error')
    expect(container.querySelector('.animation-lock-shake')).toBeInTheDocument()
    expect(onUnlocked).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('lock.password_placeholder'))
    await user.type(screen.getByLabelText('lock.password_placeholder'), 'secret')
    await user.click(screen.getByRole('button', { name: 'lock.enter' }))

    await waitFor(() =>
      expect(ipcRequestMock).toHaveBeenLastCalledWith('lock.unlock', {
        password: 'secret',
        bypassForSevenDays: false
      })
    )
    expect(onUnlocked).toHaveBeenCalledWith(123456)
  })

  it('passes the seven-day bypass choice to the main process', async () => {
    const onUnlocked = vi.fn()
    ipcRequestMock.mockResolvedValueOnce({ ok: true, bypassUntil: 999 })
    const user = userEvent.setup()
    render(<LockScreen onUnlocked={onUnlocked} />)

    await user.type(screen.getByLabelText('lock.password_placeholder'), 'secret')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'lock.enter' }))

    await waitFor(() =>
      expect(ipcRequestMock).toHaveBeenCalledWith('lock.unlock', {
        password: 'secret',
        bypassForSevenDays: true
      })
    )
  })

  it('reveals the static reset instructions from the forgot-password entry', async () => {
    const user = userEvent.setup()
    render(<LockScreen onUnlocked={vi.fn()} />)

    expect(screen.queryByText('lock.forgot_hint')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'lock.forgot' }))
    expect(screen.getByText('lock.forgot_hint')).toBeInTheDocument()
  })
})
