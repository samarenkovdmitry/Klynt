'use client'

// Experimental storytelling landing. Self-contained draft — safe to delete.
// Reuses AuthModal + i18n keys for shared chrome; story copy lives inline.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import AccessModal from '@/components/AccessModal'
import AuthModal from '@/components/AuthModal'
import type { AuthMode } from '@/components/AuthForm'
import LandingPreview from '@/components/LandingPreview'
import LayerArtwork from '@/components/LayerArtwork'
import styles from './landing.module.css'
import { FigmaIcon, LinearIcon, SlackIcon, TelegramIcon } from '@/components/icons/BrandIcons'
import { t } from '@/lib/i18n'
import { logoMarkSrc, logoSrc } from '@/lib/market'
import {
  RiCheckLine,
  RiErrorWarningLine,
  RiLoader4Line,
} from '@remixicon/react'

function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px 10% 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`md:transition-all md:duration-500 md:ease-out ${
        shown ? 'md:translate-y-0 md:opacity-100' : 'md:translate-y-4 md:opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  )
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const PREVIEW_WIDTH = 1100
const PREVIEW_HEIGHT = 700

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

// The dashboard reveals with a short slide-up as it scrolls into view.
function DashboardReveal() {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const innerRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(0)
  const [contentH, setContentH] = useState(0)

  useIsomorphicLayoutEffect(() => {
    const wrap = wrapRef.current
    const content = contentRef.current
    if (!wrap || !content) return
    const update = () => {
      setScale(wrap.clientWidth / PREVIEW_WIDTH)
      setContentH(content.offsetHeight)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(wrap)
    ro.observe(content)
    return () => ro.disconnect()
  }, [])

  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = innerRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.15 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrapRef} className="relative mx-auto w-full max-w-5xl">
      <div
        ref={innerRef}
        className={`relative overflow-hidden rounded-lg shadow-[0_30px_50px_rgba(27,26,23,0.14)] md:rounded-panel md:transition-all md:duration-700 md:ease-out ${
          shown ? 'md:translate-y-0 md:opacity-100' : 'md:translate-y-6 md:opacity-0'
        }`}
        style={{
          height: contentH ? `${Math.round(contentH * scale)}px` : undefined,
          aspectRatio: contentH ? undefined : `${PREVIEW_WIDTH} / ${PREVIEW_HEIGHT}`,
        }}
      >
        <div
          ref={contentRef}
          className="absolute left-1/2 top-0 w-[1100px]"
          style={{ transform: `translateX(-50%) scale(${scale})`, transformOrigin: 'top center' }}
        >
          <LandingPreview className="border-0" />
        </div>
      </div>
    </div>
  )
}

function CaptureForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const emailValid = emailRe.test(email.trim())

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

  if (status === 'success') {
    return (
      <div className="mx-auto flex min-h-14 w-full max-w-md items-center justify-center gap-2 rounded-xl bg-fill-soft px-4 py-2.5 text-left text-[15px] leading-snug text-ink md:justify-center md:text-center">
        <RiCheckLine size={18} className="mt-0.5 shrink-0 self-start text-emerald-600 md:mt-0 md:self-auto" />
        {message}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-md">
      <div className="flex h-14 items-center rounded-xl border border-line bg-white pl-5 pr-1.5 transition focus-within:border-ink">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('landing.emailPlaceholder')}
          required
          className="h-full w-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-[15px] font-medium text-[var(--accent-fg)] transition duration-200 hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {status === 'loading' ? (
            <>
              <RiLoader4Line size={16} className="animate-spin" aria-hidden="true" />
              {t('landing.submitting')}
            </>
          ) : t('landing.submit')}
        </button>
      </div>
      {status === 'error' && (
        <p role="alert" aria-live="polite" className="mt-3 text-center text-sm text-red-600">{message}</p>
      )}
    </form>
  )
}

export default function LandingV2() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)

  return (
    <div className={`relative flex min-h-screen flex-col overflow-x-clip ${styles.landing}`}>
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/">
          <img src={logoSrc()} alt="Klynt" className="h-6 w-auto" />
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
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] shadow-sm transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] hover:shadow"
          >
            {t('landing.signup')}
          </Link>
        </div>
      </header>

      <main className="relative flex-1">
        {/* Hero — the promise */}
        <section className={styles.hero}>
          <div className={styles.edgeComposition} aria-hidden="true">
            <div className={styles.edgeLeft}><LayerArtwork side="left" /></div>
            <div className={styles.edgeRight}><LayerArtwork side="right" /></div>
          </div>
          <div className={styles.heroFloatL} aria-hidden="true">
            <img src="/avatars/maya.jpg" alt="" className={styles.floatAvatar} />
            <div className={styles.floatPill}>
              <span className={styles.floatLabel}>Guest checkout</span>
              <span className={styles.floatStatus}>Keep in release</span>
            </div>
          </div>
          <div className={styles.heroFloatR} aria-hidden="true">
            <div className={styles.floatPill}>
              <span className={styles.floatLabel}>Guest checkout</span>
              <span className={styles.floatStatus}>Move to backlog</span>
            </div>
            <img src="/avatars/user2.jpg" alt="" className={styles.floatAvatar} />
          </div>
          <div className={styles.heroContent}>
            <h1 className={`${styles.heroTitle} text-ink`}>
              {t('landing.h1')}
              <br />
              {t('landing.h1.line2')}
            </h1>
            <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-ink-secondary">
              {t('landing.sub')}
            </p>
            <div className="mt-7">
              <CaptureForm />
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-3 text-xs leading-snug text-ink-faint">
              <span className="flex shrink-0 items-center gap-2">
                <FigmaIcon size={15} />
                <SlackIcon size={15} />
                <TelegramIcon size={15} />
                <LinearIcon size={15} />
              </span>
              <span>
                {t('landing.trustLine')}{' '}
                <Link
                  href="/security"
                  onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); setAccessOpen(true) } }}
                  className="font-medium text-ink underline decoration-ink-ghost underline-offset-4 transition-colors hover:decoration-ink"
                >
                  {t('landing.learnMore')}
                </Link>
              </span>
            </div>
          </div>
        </section>

        <div className={styles.storyZone}>
          <div className={styles.trail} aria-hidden="true">
            <i className={styles.t1} /><i className={styles.t2} /><i className={styles.t3} />
            <i className={styles.t4} /><i className={styles.t5} />
          </div>
        {/* Story beat 1 — the agreement */}
        <section className="relative mx-auto max-w-xl px-6 pt-8 md:pt-16">
          <Reveal>
            <p className="text-sm text-ink-faint">Two weeks ago, in a Slack thread, the team agreed:</p>
            <div className="relative mt-4 rounded-xl border border-line bg-white p-5 md:rounded-card">
              <div className="flex items-center gap-2.5">
                <img src="/avatars/maya.jpg" alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                <p className="text-sm font-medium text-ink">Maya</p>
                <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-ink-faint">
                  <SlackIcon size={14} />
                  #product-decisions
                </span>
              </div>
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <p className="text-[15px] font-medium leading-snug text-ink">
                  Guest checkout stays in the first release.
                </p>
                <span className="absolute -top-3 right-5 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 md:static">
                  <RiCheckLine size={13} />
                  Approved
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                A third of orders come through guest checkout — dropping it before launch would hit day-one revenue.
              </p>
              <p className="mt-3.5 border-t border-line pt-3 text-xs text-ink-faint">Decision<span className="mx-1" aria-hidden="true">·</span>Release scope</p>
            </div>
          </Reveal>
        </section>

        {/* Story beat 2 — the quiet change */}
        <section className="relative mx-auto max-w-xl px-6 pt-28">
          <Reveal>
            <p className="text-sm text-ink-faint">Yesterday, in Linear:</p>
            <div className="mt-4 rounded-xl border border-line bg-white p-5 md:rounded-card">
              <div className="flex items-center gap-2.5">
                <img src="/avatars/user2.jpg" alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                <p className="text-sm font-medium text-ink">Dan</p>
                <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-ink-faint">
                  <LinearIcon size={14} />
                  LUN-218
                </span>
              </div>
              <div className="mt-3.5">
                <p className="text-[15px] font-medium leading-snug text-ink">
                  Remove guest checkout from release scope
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  Moved to In progress
                </p>
              </div>
              <p className="mt-3.5 border-t border-line pt-3 text-xs text-ink-faint">
                Release scope<span className="mx-1" aria-hidden="true">·</span><span className="line-through decoration-rose-400">guest checkout</span>
              </p>
            </div>
            <p className="mt-6 text-[15px] text-ink-secondary">Nobody flagged it.</p>
          </Reveal>
        </section>

        {/* Story beat 3 — Klynt connects the two */}
        <section className="relative mx-auto max-w-xl px-6 pt-28">
          <Reveal>
            <p className="text-sm text-ink-faint">Klynt connects the two:</p>
            <div className="relative mt-4 rounded-xl border border-line bg-white p-5 md:rounded-card">
              <div className="flex items-center gap-2.5">
                <img src={logoSrc()} alt="Klynt" className="h-5 w-auto" />
                <span className="ml-auto hidden items-center gap-1.5 text-xs text-ink-faint md:inline-flex">
                  now
                </span>
              </div>
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <p className="text-[15px] font-medium leading-snug text-ink">
                  Release scope changed — guest checkout
                </p>
                <span className="absolute -top-3 right-5 inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-800 md:static">
                  <RiErrorWarningLine size={13} />
                  Disputed
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                “Guest checkout” was approved in the release scope, but Linear moved it out of scope. This conflicts with the agreed decision.
              </p>
              <div className="mt-3.5 flex items-center gap-2 border-t border-line pt-3 text-xs text-ink-faint">
                <span className="inline-flex items-center gap-1.5">
                  <SlackIcon size={13} />
                  #product-decisions
                </span>
                <span aria-hidden="true">↔</span>
                <span className="inline-flex items-center gap-1.5">
                  <LinearIcon size={13} />
                  LUN-218
                </span>
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
                <button type="button" className="whitespace-nowrap rounded-lg border border-line px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-surface sm:py-1.5">
                  Exclude from scope
                </button>
                <button type="button" className="whitespace-nowrap rounded-lg border border-line px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-surface sm:py-1.5">
                  Keep in scope
                </button>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Story beat 4 — the resolution */}
        <section className="relative mx-auto max-w-xl px-6 pt-16">
          <Reveal>
            <p className="text-sm text-ink-faint">Ten minutes later, back in Slack:</p>
            <div className="relative mt-4 rounded-xl border border-line bg-white p-5 md:rounded-card">
              <div className="flex items-center gap-2.5">
                <img src="/avatars/user2.jpg" alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                <p className="text-sm font-medium text-ink">Dan</p>
                <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-ink-faint">
                  <SlackIcon size={14} />
                  #product-decisions
                </span>
              </div>
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <p className="text-[15px] leading-snug text-ink">
                  You're right — reverting LUN-218. Guest checkout ships with the release.
                </p>
                <span className="absolute -top-3 right-5 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 md:static">
                  <RiCheckLine size={13} />
                  Resolved
                </span>
              </div>
            </div>
          </Reveal>
        </section>

        </div>

        {/* Breadth — the same drift, everywhere the team works */}
        <section className="mx-auto w-full max-w-4xl px-6 pt-28">
          <Reveal>
            <p className="text-center text-sm text-ink-faint">
              The same drift, everywhere your team works:
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="relative rounded-xl border border-line bg-white p-4 md:rounded-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-faint">
                    <FigmaIcon size={14} />
                    Figma
                  </span>
                  <span className="absolute -top-3 right-4 inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-800 md:static">
                    <RiErrorWarningLine size={11} />
                    Disputed
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-medium leading-snug text-ink">
                  Single-column checkout agreed — latest mock shows two columns
                </p>
              </div>
              <div className="relative rounded-xl border border-line bg-white p-4 md:rounded-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-faint">
                    <TelegramIcon size={14} />
                    Founders
                  </span>
                  <span className="absolute -top-3 right-4 inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-800 md:static">
                    <RiErrorWarningLine size={11} />
                    Disputed
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-medium leading-snug text-ink">
                  Launch price fixed at $29 — the landing draft still says $19
                </p>
              </div>
              <div className="relative rounded-xl border border-line bg-white p-4 md:rounded-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-faint">
                    <SlackIcon size={14} />
                    #legal
                  </span>
                  <span className="absolute -top-3 right-4 inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-800 md:static">
                    <RiErrorWarningLine size={11} />
                    Disputed
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-medium leading-snug text-ink">
                  EU hosting agreed for compliance — new vendor defaults to US
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-xl px-6 pb-28 pt-32">
          <Reveal>
            <svg className={styles.resolvedLayers} viewBox="0 0 200 132" fill="none" aria-hidden="true">
              {/* Pole and flag — Klynt literally flags changes. */}
              <path d="M44 24h20v96H44Z" fill="#3B1523" />
              <path d="M64 24h80v44H64Z" fill="#A9C8DA" />
              <path d="M64 68h44v24H64Z" fill="#E09FB4" />
            </svg>
            <div className="text-center">
              <h2 className={styles.ctaTitle}>
                See changes before they surprise you.
              </h2>
              <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-ink-secondary">
                Klynt watches the tools your team already uses and flags when new activity conflicts with what was agreed.
              </p>
              <div className="mt-7">
                <CaptureForm />
              </div>
              <p className="mt-3 text-sm text-ink-muted">{t('landing.ctaHint')}</p>
            </div>
          </Reveal>
        </section>

        {/* The answer — the dashboard itself */}
        <section className="relative z-10 mx-auto w-full max-w-6xl px-6">
          <DashboardReveal />
        </section>
        <div className={styles.footerArtwork} aria-hidden="true">
          <div className={styles.footerResolve}>
            <div className={styles.resolveAvatars}>
              <img src="/avatars/maya.jpg" alt="" className={styles.resolveAvatar} />
              <img src="/avatars/user2.jpg" alt="" className={styles.resolveAvatar} />
            </div>
            <div className={styles.resolvePill}>
              <span className={styles.floatLabel}>Guest checkout</span>
              <span className={styles.resolveStatus}>
                <RiCheckLine size={13} />
                Ships with release
              </span>
            </div>
          </div>
          <svg viewBox="0 0 1600 320" fill="none">
            <path d="M0 0h320v400H0z" fill="#F0EAEC" />
            <path d="M-80 32h480v400H-80z" fill="#A9C8DA" />
            <path d="M240 128h400v400H240z" fill="#3B1523" />
            <path d="M400 80h240v104H400z" fill="#E09FB4" />
            <path d="M640 136h320v400H640z" fill="#F0EAEC" />
            <path d="M960 56h320v400H960z" fill="#A9C8DA" />
            <path d="M1280 0h400v400H1280z" fill="#F0EAEC" />
            <path d="M1120 128h320v400H1120z" fill="#3B1523" />
            <path d="M1440 56h240v400H1440z" fill="#A9C8DA" />
          </svg>
        </div>
      </main>

      <footer className="relative z-10">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5 text-xs text-ink-faint">
          <span>© Klynt</span>
          <div className="flex items-center gap-5">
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
      {accessOpen && <AccessModal onClose={() => setAccessOpen(false)} />}
    </div>
  )
}
