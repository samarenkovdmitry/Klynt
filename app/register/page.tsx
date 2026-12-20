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
          <div>
            <h1 className="text-xl font-semibold text-ink">{t('auth.registerTitle')}</h1>
          </div>
        )
      }
    >
      <AuthForm mode="register" flush onSentChange={setSent} />
    </AuthSplitLayout>
  )
}
