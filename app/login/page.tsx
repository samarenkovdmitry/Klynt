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
          <div>
            <h1 className="text-xl font-semibold text-ink">{t('auth.loginTitle')}</h1>
          </div>
        )
      }
    >
      <AuthForm mode="login" flush onSentChange={setSent} />
    </AuthSplitLayout>
  )
}
