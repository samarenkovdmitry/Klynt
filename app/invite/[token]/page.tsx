'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { signalRouteStart } from '@/components/RouteProgress'
import { t } from '@/lib/i18n'
import { logoSrc } from '@/lib/market'

type InviteState =
  | { status: 'loading' }
  | { status: 'ready'; projectName: string; email: string; loggedIn: boolean }
  | { status: 'error'; message: string }

export default function InvitePage() {
  const params = useParams()
  const router = useRouter()
  const token = String(params.token)
  const [state, setState] = useState<InviteState>({ status: 'loading' })
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [inviteRes, supabase] = [await fetch(`/api/invites/${token}`), createClient()]
        const json = await inviteRes.json().catch(() => ({}))
        const { data: { user } } = await supabase.auth.getUser()
        if (cancelled) return
        if (!inviteRes.ok) {
          setState({ status: 'error', message: json.error || t('invite.notFound') })
        } else {
          setState({ status: 'ready', projectName: json.projectName, email: json.email, loggedIn: !!user })
        }
      } catch {
        if (!cancelled) setState({ status: 'error', message: t('invite.notFound') })
      }
    }
    load()
    return () => { cancelled = true }
  }, [token])

  const accept = async () => {
    setAccepting(true)
    try {
      const res = await fetch(`/api/invites/${token}`, { method: 'POST' })
      const json = await res.json().catch(() => ({}))
      if (res.ok && json.slug) {
        signalRouteStart()
        router.push(`/project/${json.slug}`)
      } else {
        setState({ status: 'error', message: json.error || t('invite.acceptFailed') })
      }
    } catch {
      setState({ status: 'error', message: t('invite.acceptFailed') })
    }
    setAccepting(false)
  }

  const next = `/invite/${token}`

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
        {state.status === 'loading' && (
          <div className="flex flex-col items-center gap-4 text-sm text-ink-secondary">
            <style>{`
              @keyframes planePop { 0%{transform:scale(0);opacity:0} 25%{transform:scale(1);opacity:1} 78%{opacity:1} 100%{transform:scale(1);opacity:0} }
              .plane-pop { transform-box: fill-box; transform-origin: center; animation: planePop 2.6s ease-in-out infinite; }
            `}</style>
            <svg viewBox="0 0 96 44" width="56" aria-hidden="true">
              <rect x="10" y="10" width="24" height="24" fill="#A9C8DA" className="plane-pop" />
              <rect x="38" y="10" width="24" height="24" fill="#F0EAEC" className="plane-pop" style={{ animationDelay: '.3s' }} />
              <rect x="66" y="10" width="24" height="24" fill="#3B1523" className="plane-pop" style={{ animationDelay: '.6s' }} />
            </svg>
            <span role="status">{t('invite.loading')}</span>
          </div>
        )}

        {state.status === 'error' && (
          <>
            <h1 className="mb-3 text-2xl font-semibold text-ink">{t('invite.unavailable')}</h1>
            <p className="mb-6 text-sm text-ink-secondary">{state.message}</p>
            <Link href="/project" className="text-sm font-medium text-ink underline decoration-ink-ghost underline-offset-4 transition-colors hover:decoration-ink">
              {t('invite.goToProjects')}
            </Link>
          </>
        )}

        {state.status === 'ready' && (
          <>
            <svg viewBox="0 0 260 40" width="220" aria-hidden="true" className="mx-auto mb-8 block">
              <rect x="0" y="0" width="80" height="30" fill="#F0EAEC" />
              <rect x="60" y="10" width="70" height="30" fill="#A9C8DA" />
              <rect x="150" y="0" width="50" height="24" fill="#E09FB4" />
              <rect x="190" y="14" width="70" height="26" fill="#3B1523" />
            </svg>
            <h1 className="mb-3 text-2xl font-semibold text-ink">
              {t('invite.join', { name: state.projectName })}
            </h1>
            <p className="mb-8 text-sm leading-relaxed text-ink-secondary">
              {t('invite.text')}
            </p>
            {state.loggedIn ? (
              <button
                onClick={accept}
                disabled={accepting}
                className="w-full rounded-lg bg-[var(--accent)] px-6 py-4 text-base font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {accepting ? t('invite.joining') : t('invite.accept')}
              </button>
            ) : (
              <div className="space-y-3">
                <Link
                  href={`/register?next=${encodeURIComponent(next)}`}
                  className="block w-full rounded-lg bg-[var(--accent)] px-6 py-4 text-base font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)]"
                >
                  {t('invite.signupToJoin')}
                </Link>
                <Link
                  href={`/login?next=${encodeURIComponent(next)}`}
                  className="block text-sm font-medium text-ink underline decoration-ink-ghost underline-offset-4 transition-colors hover:decoration-ink"
                >
                  {t('invite.hasAccount')}
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
