import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button, Checkbox, Input } from '@cherrystudio/ui'
import AppLogo from '@renderer/assets/images/logo.png'
import { ipcApi } from '@renderer/ipc'

interface LockScreenProps {
  onUnlocked: (bypassUntil: number | null) => void
}

/**
 * Full-window startup lock. Purely local: it only talks to the main-process
 * LockConfigService and never renders any account/network surface.
 */
export function LockScreen({ onUnlocked }: LockScreenProps) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  const [bypassForSevenDays, setBypassForSevenDays] = useState(false)
  const [failed, setFailed] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showForgotHint, setShowForgotHint] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const shakeTimerRef = useRef<number | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
    return () => {
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current)
    }
  }, [])

  const reject = () => {
    setFailed(true)
    setShaking(true)
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current)
    shakeTimerRef.current = window.setTimeout(() => setShaking(false), 450)
    inputRef.current?.focus()
    inputRef.current?.select()
  }

  const submit = async () => {
    if (submitting || password.length === 0) return

    setSubmitting(true)
    try {
      const result = await ipcApi.request('lock.unlock', { password, bypassForSevenDays })
      if (!result.ok) {
        reject()
        return
      }
      onUnlocked(result.bypassUntil)
    } catch {
      reject()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center overflow-y-auto px-6 py-10">
      <div className="flex w-full max-w-[360px] flex-col items-center">
        <div className="flex size-20 items-center justify-center rounded-2xl bg-[#1F2329] shadow-sm">
          <img src={AppLogo} alt="SkinBuddy Studio" className="size-14 rounded-xl" />
        </div>
        <h1 className="m-0 mt-5 font-semibold text-[#1F2329] text-[22px]">SkinBuddy Studio</h1>

        <form
          className="mt-7 flex w-full flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}>
          <div className={shaking ? 'animation-lock-shake' : undefined}>
            <Input
              ref={inputRef}
              type="password"
              value={password}
              autoComplete="off"
              spellCheck={false}
              aria-label={t('lock.password_placeholder')}
              placeholder={t('lock.password_placeholder')}
              aria-invalid={failed}
              disabled={submitting}
              className="h-11 rounded-xl text-center"
              onChange={(event) => {
                setPassword(event.target.value)
                setFailed(false)
              }}
            />
          </div>
          {failed && (
            <p role="alert" className="m-0 text-center text-[#D93025] text-xs">
              {t('lock.error')}
            </p>
          )}
          <Button
            type="submit"
            disabled={submitting || password.length === 0}
            className="button-primary h-11 w-full rounded-xl">
            {t('lock.enter')}
          </Button>
          <label className="flex cursor-pointer items-center justify-center gap-2 text-muted-foreground text-xs">
            <Checkbox
              size="sm"
              checked={bypassForSevenDays}
              onCheckedChange={(checked) => setBypassForSevenDays(checked === true)}
            />
            {t('lock.bypass_seven_days')}
          </label>
        </form>

        <button
          type="button"
          className="mt-5 cursor-pointer border-0 bg-transparent text-muted-foreground text-xs hover:text-foreground"
          onClick={() => setShowForgotHint((value) => !value)}>
          {t('lock.forgot')}
        </button>
        {showForgotHint && (
          <p className="mt-3 mb-0 rounded-lg border border-border bg-card p-3 text-center text-muted-foreground text-xs">
            {t('lock.forgot_hint')}
          </p>
        )}
      </div>
    </div>
  )
}
