'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { signalRouteStart } from '@/components/RouteProgress'
import { FloatingInput } from '@/components/ui/FloatingInput'
import { RiMailCheckLine } from '@remixicon/react'
import { t } from '@/lib/i18n'

export type AuthMode = 'login' | 'register'

type AuthFormProps = {
  mode: AuthMode
  onSuccess?: () => void
  onSwitchMode?: (mode: AuthMode) => void
}

export function AuthForm({ mode, onSuccess, onSwitchMode }: AuthFormProps) {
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
      <div className="text-center" aria-live="polite">
        <RiMailCheckLine size={40} className="mx-auto text-ink-faint" />
        <p className="mt-4 text-lg font-semibold text-ink">{t('auth.checkEmailTitle')}</p>
        <p className="mt-2 text-sm text-ink-muted">
          {sent === 'magic' ? t('auth.magicLinkText', { email }) : t('auth.checkEmailText', { email })}
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={resend}
          disabled={loading}
          className="mt-5 inline-block text-sm font-medium text-[var(--accent-link)] hover:underline disabled:opacity-50"
        >
          {loading ? t('auth.sending') : t('auth.resendLink')}
        </button>
        <div>
          {onSwitchMode ? (
            <button
              type="button"
              onClick={() => onSwitchMode('login')}
              className="mt-4 inline-block text-sm font-medium text-ink-secondary hover:underline"
            >
              {t('auth.backToLogin')}
            </button>
          ) : (
            <Link
              href="/login"
              className="mt-4 inline-block text-sm font-medium text-ink-secondary hover:underline"
            >
              {t('auth.backToLogin')}
            </Link>
          )}
        </div>
      </div>
    )
  }

  const switchLabel = mode === 'login' ? t('landing.signup') : t('landing.login')
  const switchTarget = mode === 'login' ? 'register' : 'login'

  return (
    <div>
      <form onSubmit={handleSubmit} className="space-y-5">
        <FloatingInput
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          label={t('auth.email')}
          required
          autoComplete="email"
        />

        {usePassword && (
          <FloatingInput
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            label={t('auth.password')}
            required
            autoComplete="current-password"
            size="lg"
          />
        )}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[var(--accent)] px-6 py-4 text-base font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? t('auth.sending')
            : mode === 'login'
              ? usePassword ? t('landing.login') : t('auth.emailMeLink')
              : t('auth.emailMeSignupLink')}
        </button>
      </form>

      {mode === 'login' && (
        <button
          type="button"
          onClick={() => {
            setUsePassword(v => !v)
            setError(null)
          }}
          className="mt-4 w-full text-center text-sm font-medium text-[var(--accent-link)] hover:underline"
        >
          {usePassword ? t('auth.useEmailLink') : t('auth.usePassword')}
        </button>
      )}

      <p className="mt-6 text-center text-sm text-ink-secondary">
        {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
        {onSwitchMode ? (
          <button
            type="button"
            onClick={() => onSwitchMode(switchTarget)}
            className="font-medium text-[var(--accent-link)] transition hover:underline"
          >
            {switchLabel}
          </button>
        ) : (
          <Link
            href={switchTarget === 'login' ? '/login' : '/register'}
            className="font-medium text-[var(--accent-link)] transition hover:underline"
          >
            {switchLabel}
          </Link>
        )}
      </p>
    </div>
  )
}
