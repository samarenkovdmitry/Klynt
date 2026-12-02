import Link from 'next/link'

import { t } from '@/lib/i18n'
import { logoSrc } from '@/lib/market'

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-white px-4">
      <div className="absolute inset-x-0 top-0">
        <div className="mx-auto w-full max-w-6xl px-6">
          <div className="flex h-[69px] items-center border-b border-line">
            <Link href="/" aria-label="Klynt">
              <img src={logoSrc()} alt="Klynt" className="h-6 w-auto" />
            </Link>
          </div>
        </div>
      </div>
      <div className="w-full max-w-[340px] text-center">
        <svg viewBox="0 0 96 76" width="72" aria-hidden="true" className="mx-auto mb-8 block">
          <rect x="4" y="8" width="44" height="28" rx="3" fill="#F0EAEC" />
          <rect x="12" y="16" width="44" height="28" rx="3" fill="#A9C8DA" />
          <g transform="rotate(-16 58 50)"><rect x="36" y="36" width="44" height="28" rx="3" fill="#3B1523" /></g>
        </svg>
        <h1 className="mb-3 text-2xl font-semibold text-ink">{t('notFound.title')}</h1>
        <p className="mb-6 text-sm text-ink-secondary">{t('notFound.text')}</p>
        <Link href="/" className="text-sm font-medium text-ink underline decoration-ink-ghost underline-offset-4 transition-colors hover:decoration-ink">
          {t('notFound.home')}
        </Link>
      </div>
    </div>
  )
}
