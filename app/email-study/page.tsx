import { buildConfirmContent } from '@/lib/send-confirm-email'
import { buildDigestContent } from '@/lib/send-digest-email'
import { buildInviteContent } from '@/lib/send-invite-email'
import { buildBetaAccessContent, buildSignInContent } from '@/lib/send-waitlist-email'

const URL = 'https://klynt.one/auth/confirm?token_hash=demo123&type=magiclink'

// Email HTML points at the deployed logo URL — rewrite to local for preview.
const localLogo = (html: string) =>
  html.replace('https://klynt.one/klynt-logo-email.png', '/klynt-logo-email.png')

const EMAILS: { title: string; note: string; html: string }[] = [
  {
    title: 'Sign in (magic link)',
    note: 'sendSignInEmail — после ввода email в форме входа',
    html: localLogo(buildSignInContent(URL).html),
  },
  {
    title: 'Confirm email',
    note: 'sendConfirmEmail — подтверждение при регистрации',
    html: localLogo(buildConfirmContent(URL).html),
  },
  {
    title: 'Beta access',
    note: 'sendBetaAccessEmail — воркспейс готов после waitlist',
    html: localLogo(buildBetaAccessContent(URL).html),
  },
  {
    title: 'Project invite',
    note: 'sendProjectInviteEmail — приглашение в проект',
    html: localLogo(buildInviteContent('Lunar mobile', 'Maya', URL).html),
  },
  {
    title: 'Daily digest',
    note: 'sendDigestEmail — сводка изменений по проекту',
    html: localLogo(buildDigestContent(
      'Lunar mobile',
      {
        headline: 'Guest checkout approved; dark mode split into two open questions',
        bullets: [
          'Mobile checkout kept to three steps — approved by Maya in #product-decisions',
          'Photo upload added to Account v6 scope by Anna',
          'Flat delivery fee agreed with pilot partners',
        ],
        needsAttention: [
          'John proposes moving Dark mode to 1.1 — two contrast fixes still need a regression pass',
          'Avatar upload moderation flow is still undecided',
        ],
      },
      'https://klynt.one/project/lunar-mobile'
    ).html),
  },
]

export default function EmailStudy() {
  return (
    <main className="min-h-screen bg-surface px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-xl font-semibold text-ink">Email study</h1>
        <p className="mt-1 text-sm text-ink-faint">
          Все шаблоны писем в новом бренде — рендер реального HTML, который уходит через Resend.
        </p>
        <div className="mt-8 space-y-10">
          {EMAILS.map((e) => (
            <section key={e.title}>
              <h2 className="text-sm font-semibold text-ink">{e.title}</h2>
              <p className="mt-0.5 text-xs text-ink-faint">{e.note}</p>
              <iframe
                title={e.title}
                srcDoc={e.html}
                className="mt-3 h-[560px] w-full rounded-card border border-line bg-white"
              />
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
