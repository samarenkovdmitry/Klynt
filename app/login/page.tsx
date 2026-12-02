'use client'

import { useState } from 'react'
import { AuthForm } from '@/components/AuthForm'
import { AuthSplitLayout } from '@/components/AuthSplitLayout'
import { t } from '@/lib/i18n'

export default function LoginPage() {
  const [sent, setSent] = useState(false)
  return (
    <AuthSplitLayout
      intro={
        !sent && (
          <div className="mb-8">
            <p className="text-xs text-ink-faint">{t('auth.loginEyebrow')}</p>
            <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.02em] text-ink">{t('auth.loginTitle')}</h1>
            <p className="mt-2 text-sm text-ink-muted">{t('auth.loginTagline')}</p>
          </div>
        )
      }
    >
      <AuthForm mode="login" onSentChange={setSent} />
    </AuthSplitLayout>
  )
}
