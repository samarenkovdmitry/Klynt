'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { RiArrowRightUpLine, RiCloseLine } from '@remixicon/react'
import { FigmaIcon, LinearIcon, SlackIcon, TelegramIcon } from '@/components/icons/BrandIcons'
import { t } from '@/lib/i18n'
import type { ReactNode } from 'react'

const READ_ICONS = [<SlackIcon size={15} />, <TelegramIcon size={15} />, <FigmaIcon size={15} />, <LinearIcon size={15} />]


function Items({ k, icons }: { k: string; icons?: ReactNode[] }) {
  return (
    <ul className={`space-y-2 text-sm leading-snug text-ink-secondary ${icons ? '' : 'list-disc pl-4'}`}>
      {t(k).split('\n').map((item, i) => (
        <li key={i} className={icons ? 'flex items-start gap-2.5' : undefined}>
          {icons && <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-ink-faint">{icons[i]}</span>}
          <span>{item}</span>
        </li>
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
          className="pointer-events-auto relative my-auto w-full max-w-2xl overflow-hidden rounded-[28px] bg-white shadow-float"
        >
        <div className="flex items-center justify-between px-7 pt-6">
          <h2 className="text-xl font-semibold text-ink">{t('landing.learnMore')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('auth.close')}
            className="icon-btn -mr-2 -mt-1.5"
          >
            <RiCloseLine size={20} />
          </button>
        </div>

        <div className="grid gap-x-8 gap-y-6 px-7 py-6 sm:grid-cols-2">
          <div>
            <p className="mb-2.5 text-[13px] font-medium text-ink">{t('security.s1.title')}</p>
            <Items k="security.s1.items" icons={READ_ICONS} />
          </div>
          <div>
            <p className="mb-2.5 text-[13px] font-medium text-ink">{t('security.s2.title')}</p>
            <Items k="security.s2.items" />
          </div>
        </div>

        <div className="px-7 pb-6">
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
