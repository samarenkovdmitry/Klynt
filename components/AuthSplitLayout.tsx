'use client'

// Centered auth pages with a quiet crystal backdrop. Shared by /login and /register.

import Link from 'next/link'
import { logoSrc } from '@/lib/market'
import { t } from '@/lib/i18n'
import { RiArrowLeftSLine } from '@remixicon/react'

export function AuthSplitLayout({
  intro,
  children,
}: {
  intro?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="tasa-root flex min-h-screen flex-col bg-white px-5 pb-5 pt-4 md:px-6 md:pb-6" style={{ fontFamily: "'TASA Explorer', var(--font-switzer), system-ui, sans-serif", letterSpacing: '-0.01em' }}>
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center py-2">
        <Link href="/" className="inline-flex items-center gap-0.5 text-sm text-ink-faint transition hover:text-ink">
          <RiArrowLeftSLine size={17} aria-hidden="true" />
          {t('auth.backHome')}
        </Link>
      </header>

      {/* Full-bleed brand background — whole screen */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          background: [
            'radial-gradient(70% 55% at 12% 0%, rgba(169,200,218,0.8), transparent 70%)',
            'radial-gradient(65% 50% at 88% 12%, rgba(224,159,180,0.6), transparent 70%)',
            'radial-gradient(90% 60% at 50% 100%, rgba(255,255,255,0.75), transparent 75%)',
            'linear-gradient(160deg, #DBE6EE 0%, #EDE7ED 50%, #F4F1F0 100%)',
          ].join(', '),
        }}
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-60 sm:opacity-90"
          style={{ backgroundImage: "url('/auth-crystal.svg')" }}
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center pt-4">
        <Link href="/" aria-label="Klynt home" className="inline-block">
          <img src={logoSrc()} alt="Klynt" className="h-6 w-auto" />
        </Link>
        <p className="mt-5 text-center text-sm text-ink-faint">
          {t('auth.promoNote')}
        </p>

        <section className="mt-5 flex w-full items-center justify-center pb-10 pt-4">
          <div className="w-full max-w-[420px] overflow-hidden rounded-[28px] bg-white shadow-float">
            {intro && <div className="px-7 pt-6">{intro}</div>}
            {children}
          </div>
        </section>
      </div>
    </div>
  )
}
