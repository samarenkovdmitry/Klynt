'use client'

// Experimental storytelling landing. Self-contained draft — safe to delete.
// Reuses AuthModal + i18n keys for shared chrome; story copy lives inline.

import { useState } from 'react'
import Link from 'next/link'
import AccessModal from '@/components/AccessModal'
import AuthModal from '@/components/AuthModal'
import type { AuthMode } from '@/components/AuthForm'
import styles from './landing.module.css'
import { FigmaIcon, LinearIcon, SlackIcon, TelegramIcon } from '@/components/icons/BrandIcons'
import { t } from '@/lib/i18n'
import { logoMarkSrc, logoSrc } from '@/lib/market'
import { RiArrowDownSLine, RiArrowRightSLine, RiCheckLine, RiErrorWarningLine, RiLoader4Line, RiProhibitedLine, RiQuestionLine, RiSettingsLine } from '@remixicon/react'

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const MOCK_FEED = [
  { source: 'slack', avatar: '/avatars/mike.jpg', author: 'Mike', verb: 'proposed changes to', subject: 'Dark mode after launch', time: '3d' },
  { source: 'slack', avatar: '/avatars/sara.jpg', author: 'Sara', verb: 'raised', subject: 'Delivery time estimate', time: '1w', pill: 'disputed' },
  { source: 'telegram', avatar: '/avatars/priya.jpg', author: 'Priya', verb: 'raised', subject: 'Address entry', time: '1w' },
  { source: 'telegram', avatar: '/avatars/priya.jpg', author: 'Priya', verb: 'proposed changes to', subject: 'Accessibility', time: '1w' },
  { source: 'slack', avatar: '/avatars/john.jpg', author: 'John', verb: 'requested removing', subject: 'Dark mode', time: '1w', pill: 'disputed' },
]

const MOCK_QUESTIONS = [
  { q: 'Show an exact arrival time or a range?', current: 'In progress', currentClass: 'text-status-info', icon: 'slack', author: 'Sara', time: '10 d ago' },
  { q: 'Ship dark mode in this release or defer it to 1.1?', current: 'Approved', currentClass: 'text-status-ok', icon: 'slack', author: 'John', time: '11 d ago' },
  { q: 'Include avatar upload in the MVP or keep initials only?', current: 'Out of scope', currentClass: 'text-ink-faint', icon: 'figma', author: 'Anna', time: '11 d ago' },
]

const MOCK_FACTS = [
  { subject: 'Avatar upload', icon: 'figma', status: 'Needs decision', pill: 'bg-status-wait-bg text-status-wait', StatusIcon: RiQuestionLine, time: '4 d ago' },
  { subject: 'Dark mode', icon: 'slack', status: 'Disputed', pill: 'bg-status-bad-bg text-status-bad', StatusIcon: RiErrorWarningLine, time: '1 w ago' },
  { subject: 'Pricing block', icon: 'slack', status: 'Approved', pill: 'bg-status-ok-bg text-status-ok', StatusIcon: RiCheckLine, time: '40 d ago' },
  { subject: 'EU hosting', icon: 'linear', status: 'Out of scope', pill: 'bg-fill text-ink-secondary', StatusIcon: RiProhibitedLine, time: '2 w ago' },
]

const mockSourceIcon = (source: string, size: number) =>
  source === 'figma' ? <FigmaIcon size={size} /> : source === 'slack' ? <SlackIcon size={size} /> : source === 'linear' ? <LinearIcon size={size} /> : <TelegramIcon size={size} />

// Static dashboard mock — mirrors the real feed/questions/registry markup,
// framed as a browser window.
function AdminMock() {
  return (
    <div className="rounded-[30px] bg-[#17181C] p-1 shadow-[0_30px_60px_rgba(27,26,23,0.18)]">
    <div className="overflow-hidden rounded-[32.5px] bg-white" style={{ zoom: 0.8 }}>
      {/* Gradient zone — the nav sits on it, feed rows below */}
      <div className="text-base text-ink-secondary" style={{ background: 'linear-gradient(115deg, #E7EDF2 0%, #EFEAF0 60%, #F2EEF0 100%)' }}>
        <div className="grid h-14 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center px-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoMarkSrc()} alt="Klynt" className="h-6 w-6 justify-self-start" />
          <span className="flex items-center gap-1 justify-self-center text-base font-medium text-ink">
            Lunar mobile
            <RiArrowDownSLine size={17} className="shrink-0 text-ink-faint" aria-hidden="true" />
          </span>
          <span className="flex items-center gap-3.5 justify-self-end">
            <span className="text-xs text-ink-faint max-sm:hidden">Synced 2 d ago</span>
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full" aria-hidden="true">
              <RiSettingsLine size={20} className="text-ink" />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-status-wait-dot" />
            </span>
          </span>
        </div>
        <div className="px-2 pb-3">
        {MOCK_FEED.map((e, i) => (
          <div key={i} className="mx-auto flex w-full max-w-[916px] items-center gap-3 rounded-xl px-3 py-2">
            <span className="mr-2 flex w-8 shrink-0 items-center justify-center max-sm:hidden" aria-hidden="true">{mockSourceIcon(e.source, 16)}</span>
            <span className="inline-flex h-7 w-7 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.avatar} alt="" className="h-full w-full rounded-full object-cover" />
            </span>
            <span className="min-w-0 flex-1 truncate">
              <span className="font-medium text-ink">{e.author}</span>{' '}
              <span className="text-ink-muted">{e.verb}</span>{' '}
              <span className="font-medium text-ink">{e.subject}</span>
            </span>
            {e.pill === 'disputed' && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white pl-1.5 pr-2 py-0.5 text-[11px] font-medium text-status-bad">
                <RiErrorWarningLine size={13} />
                Disputed
              </span>
            )}
            <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-ink-faint">
              <span className={`h-2 w-2 rounded-full ${i < 2 ? 'bg-unread' : 'opacity-0'}`} aria-hidden="true" />
              {e.time}
            </span>
          </div>
        ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[980px] px-3 pb-10 sm:px-8">
      <p className="mb-2 mt-12 text-sm text-ink-faint sm:mb-6">The team has 3 open questions.</p>
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-3 pt-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:min-w-[76%] [&>*]:snap-start sm:mx-0 sm:px-0 sm:pb-0 sm:pt-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:[&>*]:min-w-0 lg:grid-cols-3">
        {MOCK_QUESTIONS.map((card, i) => (
          <div key={i} className="relative flex min-h-[120px] flex-col rounded-card border border-line-soft bg-white p-4 sm:p-5">
            <p className="absolute -top-2.5 right-4 bg-white px-1.5 text-xs font-semibold leading-4">
              <span className="font-normal text-ink-ghost">Current: </span>
              <span className={card.currentClass}>{card.current}</span>
            </p>
            <h3 className="break-words text-base font-medium leading-snug text-ink">{card.q}</h3>
            <p className="mt-auto flex items-center gap-x-2 pt-2.5 text-xs text-ink-muted">
              {mockSourceIcon(card.icon, 13)}
              <span>Raised by {card.author} · <span className="text-ink-faint">{card.time}</span></span>
            </p>
          </div>
        ))}
      </div>

      <p className="mt-3 flex items-center gap-1.5 py-2 text-sm text-ink-faint">
        <RiArrowRightSLine size={14} className="shrink-0 text-ink-ghost" aria-hidden="true" />
        Resolved questions <span className="text-ink-ghost">1</span>
      </p>

      <div className="mt-8">
        <p className="py-2 text-sm text-ink-faint">
          15 decisions · 2 sources <span className="text-ink-ghost">· checked 3 d ago</span>
        </p>
        <div className="mt-3 divide-y divide-line-soft rounded-card border border-line-soft bg-white">
          {MOCK_FACTS.map((fact, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center text-ink-faint">{mockSourceIcon(fact.icon, 14)}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-ink">{fact.subject}</span>
              <span className={`inline-flex shrink-0 items-center gap-1 rounded-full pl-1.5 pr-2 py-0.5 text-[11px] font-medium ${fact.pill}`}>
                <fact.StatusIcon size={13} />
                {fact.status}
              </span>
              <span className="shrink-0 text-xs text-ink-ghost">{fact.time}</span>
            </div>
          ))}
          <div className="flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium text-ink-muted">
            All project decisions <span className="text-ink-ghost">15</span>
            <RiArrowRightSLine size={14} className="shrink-0 rotate-90 text-ink-faint" aria-hidden="true" />
          </div>
        </div>
      </div>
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
      <div className="mx-auto flex min-h-14 w-full max-w-md items-center justify-center gap-2 rounded-full bg-fill-soft px-6 py-2.5 text-left text-[15px] leading-snug text-ink md:justify-center md:text-center">
        <RiCheckLine size={18} className="mt-0.5 shrink-0 self-start text-emerald-600 md:mt-0 md:self-auto" />
        {message}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-md">
      <div className="flex h-14 items-center rounded-full border border-transparent bg-white pl-6 pr-2 shadow-[0_4px_16px_rgba(21,26,35,0.09)] transition focus-within:border-ink/15">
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
          className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 text-[15px] font-medium text-[var(--accent-fg)] transition duration-200 hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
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

export default function LandingV3() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)

  return (
    <div className={`tasa-root relative flex min-h-screen flex-col overflow-x-clip ${styles.landing}`} style={{ fontFamily: "'TASA Explorer', var(--font-switzer), sans-serif", letterSpacing: '-0.01em' }}>
      {/* Full-bleed crystal backdrop — same layer as auth pages */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-80 sm:opacity-100"
          style={{ backgroundImage: "url('/auth-crystal.svg')" }}
        />
      </div>
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/">
          <img src={logoSrc()} alt="Klynt" className="h-6 w-auto" />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); setAuthMode('login') } }}
            className="inline-flex min-h-10 items-center rounded-full px-4 text-sm font-medium text-ink-secondary transition hover:bg-black/5 hover:text-ink"
          >
            {t('landing.login')}
          </Link>
          <Link
            href="/register"
            onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); setAuthMode('register') } }}
            className="inline-flex min-h-10 items-center rounded-full bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] shadow-sm transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] hover:shadow"
          >
            {t('landing.signup')}
          </Link>
        </div>
      </header>

      <main className="relative flex-1">
        {/* Hero — the promise */}
        <section className={styles.hero}>
          <div className={styles.heroFloatL} aria-hidden="true">
            <span className={styles.floatAvatarWrap}>
              <img src="/avatars/maya.jpg" alt="" className={styles.floatAvatar} />
              <span className={styles.floatSrcBadge}>{mockSourceIcon('slack', 12)}</span>
            </span>
            <div className={styles.floatPill}>
              <span className="text-ink-secondary">Guest checkout</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-status-ok-bg px-2 py-0.5 text-[11px] font-medium text-status-ok">
                <RiCheckLine size={13} />
                Approved
              </span>
            </div>
          </div>
          <div className={styles.heroFloatR} aria-hidden="true">
            <div className={styles.floatPill}>
              <span className="text-ink-secondary">Guest checkout</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-fill px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                <RiProhibitedLine size={13} />
                Out of scope
              </span>
            </div>
            <span className={styles.floatAvatarWrap}>
              <img src="/avatars/mike.jpg" alt="" className={styles.floatAvatar} />
              <span className={styles.floatSrcBadge}>{mockSourceIcon('linear', 12)}</span>
            </span>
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

        {/* Product preview — the real dashboard, statically mocked */}
        <section aria-label="Product preview" className="relative z-10 mx-auto w-full max-w-[1100px] px-6 pb-24 pt-4">
          <AdminMock />
        </section>

        <section className={styles.agreementStory} aria-labelledby="agreement-story-title">
          <h2 id="agreement-story-title" className={styles.agreementTitle}>
            Plans change.<br />
            Know when<br className="hidden sm:block" /> agreements do.
          </h2>

          <div className={styles.agreementThread}>
            <div className={styles.agreementQuote}>
              <span className={styles.agreementAvatarWrap}>
                <img src="/avatars/maya.jpg" alt="" className={styles.agreementAvatar} />
                <span className={styles.agreementBadge}><FigmaIcon size={11} /></span>
              </span>
              <div className={styles.agreementBubble}>
                <p className={styles.agreementMeta}>Maya <span>· in Figma</span></p>
                <p className={styles.agreementText}>“Guest checkout is approved.”</p>
              </div>
            </div>
            <div className={styles.agreementLogged} aria-hidden="true">
              <img src={logoMarkSrc()} alt="" className="h-3.5 w-3.5" />
              <span>Logged as a decision</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-status-ok-bg px-2 py-0.5 text-[11px] font-medium text-status-ok">
                <RiCheckLine size={12} />
                Approved
              </span>
            </div>
            <div className={styles.agreementQuote}>
              <span className={styles.agreementAvatarWrap}>
                <img src="/avatars/mike.jpg" alt="" className={styles.agreementAvatar} />
                <span className={styles.agreementBadge}><SlackIcon size={11} /></span>
              </span>
              <div className={styles.agreementBubble}>
                <p className={styles.agreementMeta}>Mike <span>· in Slack</span></p>
                <p className={styles.agreementText}>“Let’s leave it out of this release.”</p>
              </div>
            </div>
            <div className={styles.agreementQuestion}>
              <div className={styles.agreementQuestionLabel}>
                <img src={logoMarkSrc()} alt="" className="h-4 w-4" />
                Klynt spotted a change
              </div>
              <p className="mt-4 text-xs font-normal text-ink-ghost">Current: <span className="font-semibold text-status-bad">Disputed</span></p>
              <p className="mt-1.5 text-lg font-medium leading-snug text-ink">Guest checkout — still in scope?</p>
              <div className="mt-4 flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                  <RiErrorWarningLine size={13} className="text-status-bad" />
                  Asked Maya and Mike
                </p>
                <div className={styles.agreementPeople} aria-label="Maya and Mike">
                  <img src="/avatars/maya.jpg" alt="" />
                  <img src="/avatars/mike.jpg" alt="" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.agreementCta} aria-labelledby="agreement-cta-title">
          <h2 id="agreement-cta-title" className="text-xl font-medium tracking-tight text-ink sm:text-2xl">
            Keep your team on the same page.
          </h2>
          <Link
            href="/register"
            onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); setAuthMode('register') } }}
            className={`${styles.agreementCtaButton} mt-7 inline-flex min-h-14 items-center gap-2 rounded-full bg-[var(--accent)] pl-9 pr-7 text-base font-medium text-[var(--accent-fg)] transition hover:bg-[var(--accent-hover)] active:scale-[0.98]`}
          >
            {t('landing.submit')}
            <RiArrowRightSLine size={19} aria-hidden="true" />
          </Link>
        </section>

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
