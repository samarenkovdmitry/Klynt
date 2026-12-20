'use client'

import { useEffect } from 'react'

import { t } from '@/lib/i18n'

export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  busy = false,
  busyLabel,
  onConfirm,
  onCancel,
}: {
  title: string
  body: string
  confirmLabel: string
  busy?: boolean
  busyLabel?: string
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onCancel() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onCancel])

  return (
    <div
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-black/30"
      onClick={() => !busy && onCancel()}
    >
      <div className="pointer-events-none flex min-h-full items-center justify-center px-4">
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          className="pointer-events-auto my-auto w-full max-w-sm rounded-panel bg-white p-6 shadow-float"
          onClick={(e) => e.stopPropagation()}
        >
        <h2 id="confirm-dialog-title" className="text-base font-semibold text-ink">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={busy}
            className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition duration-200 active:scale-[0.98] hover:border-line-strong hover:text-ink disabled:opacity-50"
          >
            {t('settings.cancel')}
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            autoFocus
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white transition duration-200 active:scale-[0.98] hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? (busyLabel || confirmLabel) : confirmLabel}
          </button>
        </div>
        </div>
      </div>
    </div>
  )
}
