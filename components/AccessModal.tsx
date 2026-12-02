'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { RiArrowRightUpLine, RiCloseLine } from '@remixicon/react'
import { t } from '@/lib/i18n'

function Items({ k }: { k: string }) {
  return (
    <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-ink-secondary">
      {t(k).split('\n').map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}

export default function AccessModal({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    const prevDocOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'

    const focusTimer = window.setTimeout(() => {
      dialogRef.current?.querySelector<HTMLElement>('button')?.focus()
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
          aria-label={t('landing.learnMore')}
          className="pointer-events-auto relative my-auto w-full max-w-md rounded-card bg-white p-7 shadow-2xl"
        >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">{t('landing.learnMore')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('auth.close')}
            className="-mr-1.5 flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-fill hover:text-ink-secondary"
          >
            <RiCloseLine size={20} />
          </button>
        </div>

        <div className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-ink">{t('security.s1.title')}</p>
            <Items k="security.s1.items" />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-ink">{t('security.s2.title')}</p>
            <Items k="security.s2.items" />
          </div>
        </div>

        <div className="mt-6 border-t border-line pt-4">
          <Link
            href="/security"
            className="inline-flex items-center gap-1 text-sm font-medium text-ink underline decoration-ink-ghost underline-offset-4 transition-colors hover:decoration-ink"
          >
            Read the full security overview
            <RiArrowRightUpLine size={14} />
          </Link>
        </div>
        </div>
      </div>
    </div>
  )
}
