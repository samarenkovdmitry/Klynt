'use client'

import { useState } from 'react'
import { AuthForm } from '@/components/AuthForm'
import { AuthSplitLayout } from '@/components/AuthSplitLayout'
import { t } from '@/lib/i18n'

export default function RegisterPage() {
  const [sent, setSent] = useState(false)
  return (
    <AuthSplitLayout
      intro={
        !sent && (
          <div className="mb-8">
            <p className="text-xs text-ink-faint">{t('auth.registerEyebrow')}</p>
            <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.02em] text-ink">{t('auth.registerTitle')}</h1>
            <p className="mt-2 text-sm text-ink-muted">{t('auth.registerTagline')}</p>
          </div>
        )
      }
    >
      <AuthForm mode="register" onSentChange={setSent} />
    </AuthSplitLayout>
  )
}
