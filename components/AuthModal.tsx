'use client'

import { useEffect, useRef, useState } from 'react'
import { RiCloseLine } from '@remixicon/react'
import { AuthForm, type AuthMode } from '@/components/AuthForm'
import { t } from '@/lib/i18n'

type AuthModalProps = {
  mode: AuthMode
  onClose: () => void
  onModeChange: (mode: AuthMode) => void
}

export default function AuthModal({ mode, onClose, onModeChange }: AuthModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    // Lock the root scroller only — overflow on body would un-stick the topbar.
    const prevDocOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'

    const focusTimer = window.setTimeout(() => {
      const coarse = window.matchMedia('(pointer: coarse)').matches
      const target = coarse
        ? dialogRef.current
        : dialogRef.current?.querySelector<HTMLElement>('input, button:not([aria-label])') || dialogRef.current
      target?.focus()
    }, 0)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab' || !dialogRef.current) return
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      )
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = prevDocOverflow
      previousFocus?.focus()
    }
  }, [onClose])

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return
    dialogRef.current?.querySelector<HTMLElement>('input')?.focus()
  }, [mode])

  return (
    <div
      className="share-backdrop-enter fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/30"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="pointer-events-none flex min-h-full items-center justify-center p-4">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={mode === 'login' ? t('landing.login') : t('landing.signup')}
          tabIndex={-1}
          className="pointer-events-auto relative my-auto w-full max-w-sm rounded-card bg-white p-7 shadow-2xl outline-none"
        >
        <div className="mb-5 flex items-center justify-between">
          {!sent ? (
            <div role="group" className="flex items-baseline gap-6">
              {(['login', 'register'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => onModeChange(m)}
                  className={`text-base font-semibold transition-colors ${
                    mode === m ? 'text-ink' : 'text-ink-faint hover:text-ink-secondary'
                  }`}
                >
                  {m === 'login' ? t('landing.login') : t('landing.signup')}
                </button>
              ))}
            </div>
          ) : <span />}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('auth.close')}
            className="-mr-1.5 flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-fill hover:text-ink-secondary"
          >
            <RiCloseLine size={20} />
          </button>
        </div>

        <AuthForm mode={mode} onSuccess={onClose} onSwitchMode={onModeChange} onSentChange={setSent} hideSwitch />
        </div>
      </div>
    </div>
  )
}
