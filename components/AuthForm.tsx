'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { signalRouteStart } from '@/components/RouteProgress'
import { RiArrowLeftLine, RiArrowRightLine, RiLoader4Line } from '@remixicon/react'
import { t } from '@/lib/i18n'

export type AuthMode = 'login' | 'register'

type AuthFormProps = {
  mode: AuthMode
  onSuccess?: () => void
  onSwitchMode?: (mode: AuthMode) => void
  onSentChange?: (sent: boolean) => void
  hideSwitch?: boolean
  flush?: boolean
}

export function AuthForm({ mode, onSuccess, onSwitchMode, onSentChange, hideSwitch, flush }: AuthFormProps) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState<'magic' | 'confirm' | null>(null)
  const [usePassword, setUsePassword] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('error') === 'confirm') setError(t('auth.linkExpired'))
  }, [])

  useEffect(() => {
    setError(null)
    setSent(null)
    setUsePassword(false)
  }, [mode])

  useEffect(() => {
    onSentChange?.(sent !== null)
  }, [sent, onSentChange])

  const safeNext = () => {
    const next = new URLSearchParams(window.location.search).get('next')
    return next && next.startsWith('/') && !next.startsWith('//') ? next : '/project'
  }

  const sendMagicLink = async () => {
    const res = await fetch('/api/auth/magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, next: safeNext() }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || t('auth.emailSendFailed'))
    setSent('magic')
  }

  const sendConfirmation = async () => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, next: safeNext() }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || t('auth.emailSendFailed'))
    setSent('confirm')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    setLoading(true)
    try {
      if (mode === 'register') {
        await sendConfirmation()
      } else if (usePassword) {
        const supabase = createClient()
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw new Error(signInError.message)
        signalRouteStart()
        onSuccess?.()
        router.push(safeNext())
      } else {
        await sendMagicLink()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.emailSendFailed'))
    } finally {
      setLoading(false)
    }
  }

  const resend = async () => {
    setError(null)
    setLoading(true)
    try {
      if (sent === 'magic') await sendMagicLink()
      else await sendConfirmation()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.emailSendFailed'))
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className={`text-center ${flush ? 'px-7 pb-7 pt-2' : ''}`} aria-live="polite">
        <svg viewBox="0 0 120 84" width="104" aria-hidden="true" className="mx-auto">
          <rect x="8" y="20" width="104" height="60" fill="#A9C8DA" />
          <polygon points="8,20 112,20 60,62" fill="#3B1523" />
          <rect x="96" y="4" width="26" height="26" fill="#E09FB4" />
        </svg>
        <p className="mt-4 text-lg font-semibold text-ink">{t('auth.checkEmailTitle')}</p>
        <p className="mt-2 text-sm text-ink-muted">
          {sent === 'magic' ? t('auth.magicLinkText', { email }) : t('auth.checkEmailText', { email })}
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={resend}
          disabled={loading}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink underline underline-offset-4 decoration-ink-ghost transition-colors hover:decoration-ink disabled:opacity-50"
        >
          {loading && <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />}
          {loading ? t('auth.sending') : t('auth.resendLink')}
        </button>
        <div>
          {onSwitchMode ? (
            <button
              type="button"
              onClick={() => {
                setSent(null)
                onSwitchMode('login')
              }}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
            >
              <RiArrowLeftLine size={15} />
              {t('auth.backToLogin')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSent(null)}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
            >
              <RiArrowLeftLine size={15} />
              {t('auth.backToLogin')}
            </button>
          )}
        </div>
      </div>
    )
  }

  const switchLabel = mode === 'login' ? t('landing.signup') : t('landing.login')
  const switchTarget = mode === 'login' ? 'register' : 'login'
  const [switchHref, setSwitchHref] = useState(`/${switchTarget}`)

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get('next')
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      setSwitchHref(`/${switchTarget}?next=${encodeURIComponent(next)}`)
    }
  }, [switchTarget])

  const showSub = mode === 'register' || !usePassword
  return (
    <div>
      {showSub && !flush && (
        <p className="mb-5 text-[13px] text-ink-faint">
          {mode === 'login' ? t('auth.loginSub') : t('auth.registerSub')}
        </p>
      )}
      <form onSubmit={handleSubmit} className={flush ? 'mt-4' : 'space-y-4'}>
        <div>
          <label htmlFor="email" className={flush ? 'sr-only' : 'mb-1.5 block text-[13px] text-ink-muted'}>{t('auth.email')}</label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder={flush ? t('landing.emailPlaceholder') : undefined}
            className={flush
              ? 'w-full bg-transparent px-7 py-4 text-base text-ink outline-none transition placeholder:text-ink-faint'
              : 'h-12 w-full rounded-lg border border-line bg-white px-4 text-[15px] text-ink transition placeholder:text-ink-faint outline-none focus:border-ink'}
          />
        </div>

        {usePassword && (
          <div>
            <label htmlFor="password" className={flush ? 'sr-only' : 'mb-1.5 block text-[13px] text-ink-muted'}>{t('auth.password')}</label>
            <input
              id="password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder={flush ? t('auth.password') : undefined}
              className={flush
                ? 'w-full bg-transparent px-7 py-4 text-base text-ink outline-none transition placeholder:text-ink-faint'
                : 'h-12 w-full rounded-lg border border-line bg-white px-4 text-[15px] text-ink transition placeholder:text-ink-faint outline-none focus:border-ink'}
            />
          </div>
        )}

        {error && <p role="alert" className={`text-sm text-red-600 ${flush ? 'px-7 pt-3' : ''}`}>{error}</p>}

        {flush ? (
          <div className="mt-2 flex items-center justify-between gap-4 px-7 pb-6">
            <div className="min-w-0">
              {mode === 'register' && (
                <p className="text-[13px] leading-snug text-ink-faint">
                  {t('auth.registerSub')}
                </p>
              )}
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setUsePassword(v => !v)
                    setError(null)
                  }}
                  className="block text-[13px] leading-snug text-ink-faint transition hover:text-ink-secondary"
                >
                  {usePassword ? t('auth.useEmailLink') : t('auth.usePassword')}
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading && <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />}
              {loading
                ? t('auth.sending')
                : mode === 'login'
                  ? usePassword ? t('landing.login') : t('auth.emailMeLink')
                  : t('auth.emailMeSignupLink')}
              {!loading && <RiArrowRightLine size={15} aria-hidden="true" />}
            </button>
          </div>
        ) : (
          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 text-[15px] font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading && <RiLoader4Line size={16} className="animate-spin" aria-hidden="true" />}
            {loading
              ? t('auth.sending')
              : mode === 'login'
                ? usePassword ? t('landing.login') : t('auth.emailMeLink')
                : t('auth.emailMeSignupLink')}
          </button>
        )}
      </form>

      {!flush && mode === 'login' && (
        <button
          type="button"
          onClick={() => {
            setUsePassword(v => !v)
            setError(null)
          }}
          className="mt-4 w-full text-center text-sm text-ink-muted transition hover:text-ink"
        >
          {usePassword ? t('auth.useEmailLink') : t('auth.usePassword')}
        </button>
      )}

      {!hideSwitch && (
      <p className={`mt-6 text-center text-sm text-ink-secondary ${flush ? 'px-7' : ''}`}>
        {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
        {onSwitchMode ? (
          <button
            type="button"
            onClick={() => onSwitchMode(switchTarget)}
            className="font-medium text-ink underline decoration-ink-ghost underline-offset-4 transition-colors hover:decoration-ink"
          >
            {switchLabel}
          </button>
        ) : (
          <Link
            href={switchHref}
            className="font-medium text-ink underline decoration-ink-ghost underline-offset-4 transition-colors hover:decoration-ink"
          >
            {switchLabel}
          </Link>
        )}
      </p>
      )}

      <p className={`mt-7 text-center text-xs text-ink-ghost ${flush ? 'mt-5 px-7 pb-6' : ''}`}>
        {t('auth.legal')}{' '}
        <Link href="/terms" className="text-ink-muted underline underline-offset-4 decoration-ink-ghost transition-colors hover:text-ink hover:decoration-ink">{t('landing.terms')}</Link>
        {' '}and{' '}
        <Link href="/privacy" className="text-ink-muted underline underline-offset-4 decoration-ink-ghost transition-colors hover:text-ink hover:decoration-ink">{t('landing.privacy')}</Link>
      </p>
    </div>
  )
}
