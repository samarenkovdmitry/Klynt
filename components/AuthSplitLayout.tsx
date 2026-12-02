'use client'

// Split layout for auth pages: promo card with brand artwork on desktop,
// compact centered form on mobile. Shared by /login and /register.

import Link from 'next/link'
import { logoSrc } from '@/lib/market'
import { t } from '@/lib/i18n'
import LayerArtwork from '@/components/LayerArtwork'

export function AuthSplitLayout({
  intro,
  children,
}: {
  intro?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white px-5 pb-5 pt-4 md:px-6 md:pb-6">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between py-2">
        <Link href="/" aria-label="Klynt home">
          <img src={logoSrc()} alt="Klynt" className="h-6 w-auto" />
        </Link>
        <Link href="/" className="text-sm text-ink-faint transition hover:text-ink">
          &larr; {t('auth.backHome')}
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 pt-4 lg:grid-cols-[1.05fr_1fr]">
        {/* Promo card — desktop only */}
        <aside
          className="relative hidden overflow-hidden rounded-panel lg:block"
          style={{ background: 'var(--accent-surface)' }}
        >
          <div className="relative p-10 xl:p-12">
            <h2 className="text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink xl:text-[30px]">
              {t('auth.promoLine1')}
              <br />
              {t('auth.promoLine2')}
            </h2>
            <p className="mt-2 max-w-[320px] text-sm leading-relaxed text-ink-muted">{t('auth.promoNote')}</p>
          </div>
          <div className="absolute bottom-0 right-0 h-[72%] translate-x-[12%] [&>svg]:h-full [&>svg]:w-auto">
            <LayerArtwork side="right" />
          </div>
        </aside>

        {/* Form column */}
        <section className="flex items-center justify-center py-10">
          <div className="w-full max-w-[380px]">
            {intro}
            {children}
          </div>
        </section>
      </div>
    </div>
  )
}
