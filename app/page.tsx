'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import AuthModal from '@/components/AuthModal'
import type { AuthMode } from '@/components/AuthForm'
import LandingPreview from '@/components/LandingPreview'
import { FigmaIcon, LinearIcon, SlackIcon, TelegramIcon } from '@/components/icons/BrandIcons'
import { t } from '@/lib/i18n'
import { logoSrc } from '@/lib/market'
import { RiArrowRightUpLine, RiCheckLine, RiLoader4Line } from '@remixicon/react'

const PREVIEW_WIDTH = 1100
const PREVIEW_HEIGHT = 700

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

function PreviewSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-panel border border-line bg-white">
      <div className="flex h-[8%] items-center gap-2 border-b border-line bg-white px-4">
        <div className="h-2.5 w-14 rounded bg-fill" />
        <div className="ml-auto flex items-center gap-2">
          <div className="h-2.5 w-10 rounded bg-fill" />
          <div className="h-2.5 w-10 rounded bg-fill" />
          <div className="h-3 w-3 rounded-full bg-fill" />
        </div>
      </div>
      <div className="flex flex-1 gap-4 bg-app-bg p-4">
        <div className="flex-[1.7] space-y-3">
          <div className="h-3 w-28 rounded bg-line/70" />
          <div className="h-2 w-40 rounded bg-line/50" />
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-14 rounded-lg border border-line bg-white" />
            ))}
          </div>
          <div className="h-2.5 w-32 rounded bg-line/50 pt-1" />
          <div className="space-y-2 pt-1">
            <div className="h-8 rounded-lg bg-white" />
            <div className="h-8 rounded-lg bg-white" />
          </div>
        </div>
        <div className="flex-1 space-y-2.5">
          <div className="h-2.5 w-24 rounded bg-line/50" />
          <div className="h-24 rounded-lg border border-line bg-white" />
          <div className="h-24 rounded-lg border border-line bg-white" />
        </div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)

  const heroPreviewRef = useRef<HTMLDivElement>(null)
  const [heroScale, setHeroScale] = useState(0)
  const mobilePreviewRef = useRef<HTMLDivElement>(null)
  const [previewScale, setPreviewScale] = useState(0)

  // Measure before paint so the preview renders at its final scale — no visible
  // grow-from-small jump on load.
  useIsomorphicLayoutEffect(() => {
    const el = heroPreviewRef.current
    if (!el) return
    const update = () => setHeroScale(el.clientWidth / PREVIEW_WIDTH)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useIsomorphicLayoutEffect(() => {
    const el = mobilePreviewRef.current
    if (!el) return
    const update = () => setPreviewScale(el.clientWidth / PREVIEW_WIDTH)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailValid) return

    setStatus('loading')

    try {
      const res = await fetch('/api/waitlist/beta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()

      if (!res.ok) {
        setStatus('error')
        setMessage(data.error || t('landing.error'))
      } else {
        setStatus('success')
        setMessage(t('landing.success'))
        setEmail('')
      }
    } catch {
      setStatus('error')
      setMessage(t('landing.error'))
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-white">
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/">
          <img
            src={logoSrc()}
            alt="Klynt"
            className="h-6 w-auto"
          />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); setAuthMode('login') } }}
            className="rounded-lg px-4 py-2 text-sm font-medium text-ink-secondary transition hover:bg-black/5 hover:text-ink"
          >
            {t('landing.login')}
          </Link>
          <Link
            href="/register"
            onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); setAuthMode('register') } }}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] shadow-sm transition hover:bg-[var(--accent-hover)] hover:shadow"
          >
            {t('landing.signup')}
          </Link>
        </div>
      </header>

      <main className="relative flex-1">

        <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-10 lg:pt-4">
          {/* Centered: copy + capture, dashboard preview below */}
          <div className="relative z-10 mx-auto max-w-2xl pt-6 text-center">
            <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight text-ink sm:text-[40px]">
              {t('landing.h1')}
              <br />
              {t('landing.h1.line2')}
            </h1>

            <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-ink-secondary">
              {t('landing.sub')}
            </p>

            {status === 'success' ? (
              <div className="mx-auto mt-7 flex min-h-14 w-full max-w-md items-center justify-center gap-2 rounded-xl bg-fill-soft px-4 py-2.5 text-left text-[15px] leading-snug text-ink md:justify-center md:text-center">
                <RiCheckLine size={18} className="mt-0.5 shrink-0 self-start text-emerald-600 md:mt-0 md:self-auto" />
                {message}
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="mx-auto mt-7 w-full max-w-md">
              <div className="flex h-14 items-center rounded-xl border border-line bg-white pl-5 pr-1 transition focus-within:border-ink">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('landing.emailPlaceholder')}
                  required
                  autoFocus
                  className="h-full w-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className={`flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-medium transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                    emailValid
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                      : 'bg-fill text-ink-faint'
                  }`}
                >
                  {status === 'loading' ? (
                    <>
                      <RiLoader4Line size={16} className="animate-spin" aria-hidden="true" />
                      {t('landing.submitting')}
                    </>
                  ) : t('landing.submit')}
                </button>
              </div>
            </form>
            )}

            {status === 'error' && (
              <p role="alert" aria-live="polite" className="mt-3 text-sm text-red-600">{message}</p>
            )}

            {status !== 'success' && (
              <p className="mt-3 text-sm text-ink-muted">
                {t('landing.ctaHint')}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-3 text-xs leading-snug text-ink-faint">
              <span className="flex shrink-0 items-center gap-2">
                <>
                  <FigmaIcon size={15} />
                  <SlackIcon size={15} />
                  <TelegramIcon size={15} />
                  <LinearIcon size={15} />
                </>
              </span>
              <span>
                {t('landing.trustLine')}{' '}
                <Link
                  href="/security"
                  className="inline-flex items-center gap-0.5 font-medium text-ink underline decoration-ink-ghost underline-offset-4 transition-colors hover:decoration-ink"
                >
                  {t('landing.learnMore')}
                  <RiArrowRightUpLine size={12} />
                </Link>
              </span>
            </div>
          </div>

          {/* Dashboard preview centered below the copy */}
          <div ref={heroPreviewRef} className="relative mx-auto mt-14 hidden max-w-5xl lg:block">
            <div
              className="relative overflow-hidden rounded-panel drop-shadow-[0_20px_40px_rgba(27,26,23,0.10)]"
              style={
                heroScale
                  ? { height: `${Math.round(PREVIEW_HEIGHT * heroScale)}px` }
                  : { aspectRatio: `${PREVIEW_WIDTH} / ${PREVIEW_HEIGHT}` }
              }
            >
              {heroScale > 0 ? (
                <div
                  className="absolute left-1/2 top-0 w-[1100px]"
                  style={{
                    transform: `translateX(-50%) scale(${heroScale})`,
                    transformOrigin: 'top center',
                  }}
                >
                  <LandingPreview />
                </div>
              ) : (
                <PreviewSkeleton />
              )}
            </div>
          </div>
        </div>

        {/* Mobile: same story — scaled dashboard below the copy */}
        <div className="relative px-4 pb-16 lg:hidden">
          <div
            ref={mobilePreviewRef}
            className="relative overflow-hidden rounded-panel drop-shadow-[0_20px_40px_rgba(27,26,23,0.10)]"
            style={
              previewScale
                ? { height: `${Math.round(PREVIEW_HEIGHT * previewScale)}px` }
                : { aspectRatio: `${PREVIEW_WIDTH} / ${PREVIEW_HEIGHT}` }
            }
          >
            {previewScale > 0 ? (
              <div
                className="origin-top-left"
                style={{
                  width: PREVIEW_WIDTH,
                  transform: `scale(${previewScale})`,
                }}
              >
                <LandingPreview />
              </div>
            ) : (
              <PreviewSkeleton />
            )}
          </div>

        </div>

      </main>

      <footer className="relative z-10 py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-sm text-ink-muted md:flex-row">
          <p>© 2026 Klynt</p>
          <div className="flex items-center gap-4">
            <a href="mailto:hello@klynt.one" className="transition-colors hover:text-ink">hello@klynt.one</a>
            <Link href="/terms" className="transition-colors hover:text-ink">{t('landing.terms')}</Link>
            <Link href="/privacy" className="transition-colors hover:text-ink">{t('landing.privacy')}</Link>
            <Link href="/security" className="transition-colors hover:text-ink">{t('landing.security')}</Link>
          </div>
        </div>
      </footer>

      {authMode && (
        <AuthModal
          mode={authMode}
          onClose={() => setAuthMode(null)}
          onModeChange={setAuthMode}
        />
      )}
    </div>
  )
}
