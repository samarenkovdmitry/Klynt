import Link from 'next/link'
import LayerArtwork from '@/components/LayerArtwork'
import { logoMarkSrc, logoSrc } from '@/lib/market'
import { t } from '@/lib/i18n'
import { buildConfirmContent } from '@/lib/send-confirm-email'
import { buildDigestContent } from '@/lib/send-digest-email'
import { buildInviteContent } from '@/lib/send-invite-email'
import { buildBetaAccessContent, buildSignInContent } from '@/lib/send-waitlist-email'
import {
  RiArrowRightUpLine,
  RiCheckLine,
  RiCloseLine,
  RiErrorWarningLine,
  RiProhibitedLine,
  RiQuestionLine,
  RiTimeLine,
} from '@remixicon/react'

/* ---------- helpers ---------- */

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line pt-8 mt-12 first:mt-0 first:border-t-0 first:pt-0">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      {note && <p className="mt-1 text-sm text-ink-faint">{note}</p>}
      <div className="mt-6">{children}</div>
    </section>
  )
}

function Spec({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'col-span-full' : ''}>
      <div className="flex min-h-20 items-center justify-center rounded-card border border-line bg-white p-5">
        {children}
      </div>
      <p className="mt-2 text-xs text-ink-faint">{label}</p>
    </div>
  )
}

function Swatch({ name, token, hex, dark }: { name: string; token: string; hex: string; dark?: boolean }) {
  return (
    <div>
      <div className="h-16 rounded-lg border border-line" style={{ background: hex }} />
      <p className="mt-2 text-[13px] font-medium text-ink">{name}</p>
      <p className="text-xs text-ink-faint">{token}</p>
      <p className="text-xs text-ink-ghost">{hex}</p>
    </div>
  )
}

/* ---------- data ---------- */

const SURFACES = [
  { name: 'app-bg', token: 'bg-app-bg', hex: '#FFFFFF' },
  { name: 'cream', token: 'bg-cream', hex: '#F4F5F2' },
  { name: 'field', token: 'bg-field', hex: '#FAFBF9' },
  { name: 'fill', token: 'bg-fill', hex: '#EFF1EE' },
  { name: 'fill-soft', token: 'bg-fill-soft', hex: '#F4F5F3' },
  { name: 'line', token: 'border-line', hex: '#E7E9E6' },
  { name: 'line-soft', token: 'border-line-soft', hex: '#EDEFEC' },
  { name: 'line-strong', token: 'border-line-strong', hex: '#D4D8D3' },
]

const INKS = [
  { name: 'ink', token: 'text-ink', hex: '#151A23' },
  { name: 'ink-secondary', token: 'text-ink-secondary', hex: '#4F5652' },
  { name: 'ink-muted', token: 'text-ink-muted', hex: '#636A66' },
  { name: 'ink-faint', token: 'text-ink-faint', hex: '#6E746F' },
  { name: 'ink-ghost', token: 'text-ink-ghost', hex: '#B6B9B3' },
]

const PLANES = [
  { name: 'plane dark', token: '#3B1523', hex: '#3B1523' },
  { name: 'plane ice', token: '#A9C8DA', hex: '#A9C8DA' },
  { name: 'plane pink', token: '#E09FB4', hex: '#E09FB4' },
  { name: 'plane light', token: '#F0EAEC', hex: '#F0EAEC' },
]

const ACCENTS = [
  { name: 'accent', token: '--accent (CTA)', hex: '#151A23' },
  { name: 'accent-hover', token: '--accent-hover', hex: '#0F141E' },
  { name: 'accent-link', token: '--accent-link', hex: '#3B1523' },
  { name: 'accent-tint', token: '--accent-tint', hex: '#F0EAEC' },
  { name: 'accent-surface', token: '--accent-surface', hex: '#F7F2F4' },
]

const STATUSES = [
  { key: 'Approved', bar: 'bg-emerald-400', pill: 'bg-emerald-100 text-emerald-800', icon: <RiCheckLine size={13} /> },
  { key: 'In progress', bar: 'bg-blue-400', pill: 'bg-blue-100 text-blue-800', icon: <RiTimeLine size={13} /> },
  { key: 'Needs decision', bar: 'bg-amber-400', pill: 'bg-amber-100 text-amber-800', icon: <RiQuestionLine size={13} /> },
  { key: 'Disputed', bar: 'bg-rose-400', pill: 'bg-rose-100 text-rose-800', icon: <RiErrorWarningLine size={13} /> },
  { key: 'Out of scope', bar: 'bg-line-strong', pill: 'bg-fill text-ink-secondary', icon: <RiProhibitedLine size={13} /> },
]

const DEMO_URL = 'https://klynt.one/auth/confirm?token_hash=demo123&type=magiclink'
const localLogo = (html: string) => html.replace('https://klynt.one/klynt-logo-email.png', '/klynt-logo-email.png')

const EMAILS = [
  { title: 'Sign in (magic link)', html: localLogo(buildSignInContent(DEMO_URL).html) },
  { title: 'Confirm email', html: localLogo(buildConfirmContent(DEMO_URL).html) },
  { title: 'Beta access', html: localLogo(buildBetaAccessContent(DEMO_URL).html) },
  { title: 'Project invite', html: localLogo(buildInviteContent('Lunar mobile', 'Maya', DEMO_URL).html) },
  {
    title: 'Daily digest',
    html: localLogo(
      buildDigestContent('Lunar mobile', {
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
      }, 'https://klynt.one/project/lunar-mobile').html
    ),
  },
]

const NAV = [
  ['colors', 'Цвета'], ['type', 'Типографика'], ['controls', 'Контролы'],
  ['artwork', 'Артворк'], ['combos', 'Комбинации'], ['covers', 'Обложки'], ['icons', 'Иконки'], ['emails', 'Письма'],
] as const

/* ---------- page ---------- */

export default function DesignSystem() {
  return (
    <main className="min-h-screen bg-surface">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3.5">
          <img src={logoSrc()} alt="Klynt" className="h-5 w-auto" />
          <span className="text-sm font-semibold text-ink">Design system</span>
          <nav className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="text-ink-faint transition hover:text-ink">{label}</a>
            ))}
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 pb-24 pt-10">

        {/* ==================== COLORS ==================== */}
        <Section id="colors" title="Цвета" note="Токены из globals.css (@theme) + :root акценты. Меняешь токен — меняется весь продукт.">
          <p className="mb-3 text-[13px] font-semibold text-ink-secondary">Surfaces — нейтральные серые</p>
          <div className="grid grid-cols-4 gap-4 md:grid-cols-8">
            {SURFACES.map((s) => <Swatch key={s.token} {...s} />)}
          </div>
          <p className="mb-3 mt-8 text-[13px] font-semibold text-ink-secondary">Ink — текстовая шкала</p>
          <div className="grid grid-cols-3 gap-4 md:grid-cols-5">
            {INKS.map((s) => <Swatch key={s.token} {...s} />)}
          </div>
          <p className="mb-3 mt-8 text-[13px] font-semibold text-ink-secondary">Planes — палитра артворка</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {PLANES.map((s) => <Swatch key={s.token} {...s} />)}
          </div>
          <p className="mb-3 mt-8 text-[13px] font-semibold text-ink-secondary">Accent — действия и ссылки</p>
          <div className="grid grid-cols-3 gap-4 md:grid-cols-5">
            {ACCENTS.map((s) => <Swatch key={s.token} {...s} />)}
          </div>
          <p className="mb-3 mt-8 text-[13px] font-semibold text-ink-secondary">Statuses — семантические (Tailwind scale)</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {STATUSES.map((s) => (
              <div key={s.key}>
                <div className="h-16 overflow-hidden rounded-lg border border-line bg-white p-2">
                  <div className={`h-full w-full rounded-md ${s.bar} opacity-90`} />
                </div>
                <p className="mt-2 text-[13px] font-medium text-ink">{s.key}</p>
                <p className="text-xs text-ink-faint">{s.pill}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* ==================== TYPE ==================== */}
        <Section id="type" title="Типографика" note="Switzer (self-hosted, app/_fonts) — var(--font-switzer) → font-sans. Начертания 400–700.">
          <div className="space-y-6 rounded-card border border-line bg-white p-7">
            {[
              { cls: 'text-[44px] font-semibold leading-[1.02] tracking-[-0.03em] text-ink', label: 'Hero title · /v2', sample: "Know what's agreed. See what's changed." },
              { cls: 'text-2xl font-semibold text-ink', label: 'Page title · dashboard', sample: 'Lunar mobile' },
              { cls: 'text-base font-semibold text-ink', label: 'Section title', sample: 'Unread updates' },
              { cls: 'text-sm font-medium text-ink', label: 'Body strong', sample: 'Mobile checkout kept to three steps — approved in #product-decisions' },
              { cls: 'text-sm text-ink-secondary', label: 'Body secondary', sample: 'VoiceOver and targets pass; large-text checkout layout still needs a fix.' },
              { cls: 'text-[13px] text-ink-muted', label: 'Caption muted', sample: 'Marketing wants a single arrival time; dispatch only supports a range.' },
              { cls: 'text-xs text-ink-faint', label: 'Meta faint', sample: 'Slack · #product-decisions · 13d ago' },
              { cls: 'text-xs text-ink-ghost', label: 'Ghost hint', sample: 'Optional — pick channels to watch' },
            ].map((r) => (
              <div key={r.label} className="flex items-baseline gap-6 border-b border-line-soft pb-5 last:border-0 last:pb-0">
                <p className={r.cls}>{r.sample}</p>
                <p className="ml-auto shrink-0 text-xs text-ink-ghost">{r.label}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* ==================== CONTROLS ==================== */}
        <Section id="controls" title="Контролы" note="Реальные классы из продуктовых страниц — подпись под образцом = источник.">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Spec label="Primary — rounded-lg bg-[var(--accent)] (CTA везде)">
              <button className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-fg)] transition hover:bg-[var(--accent-hover)]">Sign up</button>
            </Spec>
            <Spec label="Secondary — border border-line">
              <button className="rounded-lg border border-line px-3.5 py-1.5 text-sm font-medium text-ink transition hover:bg-surface">Keep as is</button>
            </Spec>
            <Spec label="Ghost / text button">
              <button className="text-xs text-ink-faint transition-colors hover:text-ink">Mark as read</button>
            </Spec>
            <Spec label="Input — capture form (/v2 hero)">
              <div className="flex h-11 w-full items-center rounded-xl border border-line bg-white pl-4 pr-1.5 text-sm">
                <span className="text-ink-ghost">Enter your email</span>
              </div>
            </Spec>
            <Spec label="Link — underline decoration-ink-ghost">
              <span className="text-xs text-ink-faint">You control what Klynt can access.{' '}
                <span className="font-medium text-ink underline decoration-ink-ghost underline-offset-4">How access works</span>
              </span>
            </Spec>
            <Spec label="Icon button — modal close">
              <span className="flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-fill hover:text-ink-secondary"><RiCloseLine size={20} /></span>
            </Spec>
            <Spec label="Checkbox — accent-[var(--accent)]">
              <input type="checkbox" defaultChecked className="h-4 w-4 accent-[var(--accent)]" readOnly />
            </Spec>
            <Spec label="Avatar (image)">
              <img src="/avatars/maya.jpg" alt="" className="h-9 w-9 rounded-full object-cover" />
            </Spec>
            <Spec label="Avatar (initials, Avatar.tsx)">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-fill text-sm font-medium text-ink-secondary">HE</span>
            </Spec>
          </div>

          <p className="mb-3 mt-10 text-[13px] font-semibold text-ink-secondary">Status pills — STATUS_COLORS</p>
          <div className="flex flex-wrap gap-3 rounded-card border border-line bg-white p-5">
            {STATUSES.map((s) => (
              <span key={s.key} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${s.pill}`}>
                {s.icon}{s.key}
              </span>
            ))}
          </div>
          <p className="mb-3 mt-8 text-[13px] font-semibold text-ink-secondary">Decision card</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-card border border-line bg-white p-4">
              <p className="text-sm font-medium text-ink">Checkout flow</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800"><RiCheckLine size={13} />Approved</span>
                <span className="text-xs text-ink-faint">Mobile</span>
              </div>
              <p className="mt-2 text-[13px] leading-snug text-ink-muted">Mobile checkout kept to three steps.</p>
            </div>
            <div className="rounded-card border border-line bg-white p-4">
              <p className="text-sm font-medium text-ink">Dark mode</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-800"><RiErrorWarningLine size={13} />Disputed</span>
              </div>
              <p className="mt-2 text-[13px] leading-snug text-ink-muted">Dark appearance theme limited to the mobile apps.</p>
            </div>
            <div className="rounded-card border border-line bg-white p-4">
              <p className="text-sm font-medium text-ink">Avatar upload</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800"><RiQuestionLine size={13} />Needs decision</span>
              </div>
              <p className="mt-2 text-[13px] leading-snug text-ink-muted">Moderation and photo deletion still undecided.</p>
            </div>
          </div>
        </Section>

        {/* ==================== ARTWORK ==================== */}
        <Section id="artwork" title="Артворк" note="Брендовые плоскостные знаки — один язык: dark / ice / pink / light, без градиентов и теней.">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Spec label="Edge composition — hero /v2 (LayerArtwork)" wide>
              <div className="grid w-full grid-cols-2 gap-4">
                <div className="rounded-card border border-line bg-white"><LayerArtwork side="left" /></div>
                <div className="rounded-card border border-line bg-white"><LayerArtwork side="right" /></div>
              </div>
            </Spec>
            <Spec label="Footer strip — /v2" wide>
              <svg viewBox="0 0 1600 320" className="w-full" aria-hidden="true">
                <path d="M0 0h320v400H0z" fill="#F0EAEC" />
                <path d="M-80 32h480v400H-80z" fill="#A9C8DA" />
                <path d="M240 128h400v400H240z" fill="#3B1523" />
                <path d="M400 80h240v104H400z" fill="#E09FB4" />
                <path d="M640 136h320v400H640z" fill="#F0EAEC" />
                <path d="M960 56h320v400H960z" fill="#A9C8DA" />
                <path d="M1280 0h400v400H1280z" fill="#F0EAEC" />
                <path d="M1120 128h320v400H1120z" fill="#3B1523" />
                <path d="M1440 56h240v400H1440z" fill="#A9C8DA" />
              </svg>
            </Spec>
            <Spec label="Mini-flag — пустой проект (dashboard)">
              <svg viewBox="0 0 160 88" width="150" aria-hidden="true">
                <rect x="0" y="0" width="60" height="26" fill="#F0EAEC" />
                <rect x="44" y="18" width="72" height="26" fill="#A9C8DA" />
                <rect x="96" y="8" width="20" height="20" fill="#E09FB4" />
                <rect x="30" y="48" width="86" height="30" fill="#3B1523" />
                <rect x="124" y="60" width="36" height="18" fill="#A9C8DA" />
              </svg>
            </Spec>
            <Spec label="Envelope — check your inbox (AuthForm)">
              <svg viewBox="0 0 120 84" width="104" aria-hidden="true">
                <rect x="8" y="20" width="104" height="60" fill="#A9C8DA" />
                <polygon points="8,20 112,20 60,62" fill="#3B1523" />
                <rect x="96" y="4" width="26" height="26" fill="#E09FB4" />
              </svg>
            </Spec>
            <Spec label="Pop-stack loader — loading (CSS animation)">
              <svg viewBox="0 0 96 44" width="72" aria-hidden="true">
                <style>{`.plane-pop{transform-box:fill-box;transform-origin:center;animation:planePop 2.6s ease-in-out infinite}@keyframes planePop{0%{transform:scale(0);opacity:0}25%{transform:scale(1);opacity:1}78%{opacity:1}100%{transform:scale(1);opacity:0}}`}</style>
                <rect x="10" y="10" width="24" height="24" fill="#A9C8DA" className="plane-pop" />
                <rect x="38" y="10" width="24" height="24" fill="#F0EAEC" className="plane-pop" style={{ animationDelay: '.3s' }} />
                <rect x="66" y="10" width="24" height="24" fill="#3B1523" className="plane-pop" style={{ animationDelay: '.6s' }} />
              </svg>
            </Spec>
            <Spec label="Invite strip — шапка приглашения">
              <svg viewBox="0 0 260 40" width="220" aria-hidden="true">
                <rect x="0" y="0" width="80" height="30" fill="#F0EAEC" />
                <rect x="60" y="10" width="70" height="30" fill="#A9C8DA" />
                <rect x="150" y="0" width="50" height="24" fill="#E09FB4" />
                <rect x="190" y="14" width="70" height="26" fill="#3B1523" />
              </svg>
            </Spec>
            <Spec label="All-clear — пустые состояния (72px / 44px)">
              <div className="flex items-center gap-8">
                <svg viewBox="0 0 96 76" width="72" aria-hidden="true">
                  <rect x="8" y="10" width="48" height="30" fill="#F0EAEC" />
                  <rect x="18" y="18" width="48" height="30" fill="#A9C8DA" />
                  <rect x="28" y="26" width="48" height="30" fill="#3B1523" />
                  <circle cx="64" cy="48" r="15" fill="#fff" style={{ filter: 'drop-shadow(0 1px 3px rgba(21,26,35,0.14))' }} />
                  <path d="M57 48.5 62 53.5 71.5 43.5" stroke="#151A23" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <svg viewBox="0 0 72 56" width="44" aria-hidden="true">
                  <rect x="6" y="8" width="36" height="22" fill="#F0EAEC" />
                  <rect x="14" y="14" width="36" height="22" fill="#A9C8DA" />
                  <rect x="22" y="20" width="36" height="22" fill="#3B1523" />
                  <circle cx="48" cy="37" r="13" fill="#fff" style={{ filter: 'drop-shadow(0 1px 3px rgba(21,26,35,0.16))' }} />
                  <path d="M42 37.5 46 41.5 54 32.5" stroke="#151A23" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </Spec>
            <Spec label="Float — аватар + пил поверх плоскостей (/v2 hero)">
              <div className="flex items-center">
                <img src="/avatars/maya.jpg" alt="" className="z-10 h-[52px] w-[52px] rounded-full border-2 border-white object-cover shadow-[0_2px_10px_rgba(21,26,35,.1)]" />
                <span className="-ml-6 inline-flex items-center rounded-full bg-white py-2 pl-9 pr-4 text-[13px] shadow-[0_4px_16px_rgba(21,26,35,.09)]">
                  <span className="text-ink-faint">Guest checkout</span>
                  <span className="ml-1.5 font-medium text-ink">Keep in release</span>
                </span>
              </div>
            </Spec>
          </div>
        </Section>

        {/* ==================== COMBOS ==================== */}
        <Section id="combos" title="Комбинации" note="Как элементы живут вместе — эталонные связки из продукта.">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Spec label="Trust line — иконки + текст + ссылка (/v2 hero)">
              <span className="flex items-center gap-2.5 text-xs leading-snug text-ink-faint">
                <span>{t('landing.trustLine')}</span>
                <span className="font-medium text-ink underline decoration-ink-ghost underline-offset-4">{t('landing.learnMore')}</span>
              </span>
            </Spec>
            <Spec label="Empty state — All caught up (needs attention)">
              <div className="flex w-full items-start gap-3.5 rounded-card bg-fill-soft p-5">
                <svg viewBox="0 0 72 56" width="44" aria-hidden="true" className="shrink-0">
                  <rect x="4" y="6" width="50" height="26" fill="#A9C8DA" />
                  <rect x="18" y="20" width="50" height="30" fill="#3B1523" />
                  <circle cx="44" cy="27" r="14" fill="#fff" />
                  <path d="M37.5 27.5 41.5 31.5 50.5 21.5" stroke="#151A23" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-ink">{t('dashboard.allCaughtUp')}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-ink-faint">{t('dashboard.allCaughtUpHint')}</p>
                </div>
              </div>
            </Spec>
            <Spec label="Section header + meta (/v2 story)">
              <div className="w-full text-left">
                <p className="text-sm text-ink-faint">Two weeks ago, in a Slack thread, the team agreed:</p>
                <div className="mt-3 rounded-card border border-line bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    <img src="/avatars/maya.jpg" alt="" className="h-9 w-9 rounded-full object-cover" />
                    <p className="text-sm font-medium text-ink">Maya</p>
                    <span className="ml-auto text-xs text-ink-faint">#product-decisions</span>
                  </div>
                  <p className="mt-2.5 text-sm text-ink-secondary">Guest checkout stays in the first release.</p>
                  <p className="mt-3 border-t border-line pt-3 text-xs text-ink-faint">Decision<span className="mx-1">·</span>Release scope</p>
                </div>
              </div>
            </Spec>
            <Spec label="Progress bar — статусы долями (dashboard)">
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-fill">
                <div className="bg-emerald-400 opacity-90" style={{ width: '38%' }} />
                <div className="bg-blue-400 opacity-90" style={{ width: '22%' }} />
                <div className="bg-amber-400 opacity-90" style={{ width: '14%' }} />
                <div className="bg-rose-400 opacity-90" style={{ width: '18%' }} />
              </div>
            </Spec>
          </div>
        </Section>

        {/* ==================== COVERS ==================== */}
        <Section id="covers" title="Обложки" note="Форматы соц. сетей — та же плоскостная система: белый фон, лого, полоса узора.">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Spec label="Social / OG — 1200×630 (горизонтальная)" wide>
              <div className="relative aspect-[1200/630] w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-white">
                <svg viewBox="0 0 1600 320" className="absolute bottom-0 left-1/2 w-[110%] -translate-x-1/2" aria-hidden="true">
                  <path d="M0 0h320v400H0z" fill="#F0EAEC" />
                  <path d="M-80 32h480v400H-80z" fill="#A9C8DA" />
                  <path d="M240 128h400v400H240z" fill="#3B1523" />
                  <path d="M400 80h240v104H400z" fill="#E09FB4" />
                  <path d="M640 136h320v400H640z" fill="#F0EAEC" />
                  <path d="M960 56h320v400H960z" fill="#A9C8DA" />
                  <path d="M1280 0h400v400H1280z" fill="#F0EAEC" />
                  <path d="M1120 128h320v400H1120z" fill="#3B1523" />
                  <path d="M1440 56h240v400H1440z" fill="#A9C8DA" />
                </svg>
                <div className="absolute left-[7%] top-[10%]">
                  <img src={logoSrc()} alt="Klynt" className="h-9 w-auto" />
                  <p className="mt-6 max-w-[620px] text-[44px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">Know what&apos;s agreed.<br />See what&apos;s changed.</p>
                  <p className="mt-4 text-lg text-ink-faint">klynt.one</p>
                </div>
              </div>
            </Spec>
            <Spec label="OG — тёмное поле (plane dark, белый текст)" wide>
              <div className="relative aspect-[1200/630] w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-[#3B1523]">
                <svg viewBox="0 0 1600 320" className="absolute bottom-0 left-1/2 w-[110%] -translate-x-1/2" aria-hidden="true">
                  <path d="M0 40h320v320H0z" fill="#F0EAEC" />
                  <path d="M-80 80h480v320H-80z" fill="#A9C8DA" />
                  <path d="M240 160h400v320H240z" fill="#E09FB4" />
                  <path d="M400 120h240v130H400z" fill="#F0EAEC" />
                  <path d="M640 170h320v320H640z" fill="#A9C8DA" />
                  <path d="M960 96h320v320H960z" fill="#F0EAEC" />
                  <path d="M1280 50h400v320H1280z" fill="#E09FB4" />
                  <path d="M1120 170h320v320H1120z" fill="#A9C8DA" />
                  <path d="M1440 100h240v320H1440z" fill="#F0EAEC" />
                </svg>
                <div className="absolute left-[7%] top-[10%]">
                  <img src={logoSrc()} alt="Klynt" className="h-9 w-auto brightness-0 invert" />
                  <p className="mt-6 max-w-[620px] text-[44px] font-semibold leading-[1.05] tracking-[-0.02em] text-white">Know what&apos;s agreed.<br />See what&apos;s changed.</p>
                  <p className="mt-4 text-lg text-white/60">klynt.one</p>
                </div>
              </div>
            </Spec>
            <Spec label="OG — айс-поле (ink на ICE)" wide>
              <div className="relative aspect-[1200/630] w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-[#A9C8DA]">
                <svg viewBox="0 0 100 100" className="absolute bottom-0 right-0 h-full w-[38%]" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M40 0h60v100H40z" fill="#F0EAEC" />
                  <path d="M55 35h45v65H55z" fill="#3B1523" />
                  <path d="M30 55h40v45H30z" fill="#E09FB4" />
                  <path d="M62 70h38v30H62z" fill="#F0EAEC" />
                </svg>
                <div className="absolute left-[7%] top-[10%]">
                  <img src={logoSrc()} alt="Klynt" className="h-9 w-auto" />
                  <p className="mt-6 max-w-[560px] text-[44px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">Know what&apos;s agreed.<br />See what&apos;s changed.</p>
                  <p className="mt-4 text-lg text-ink/50">klynt.one</p>
                </div>
              </div>
            </Spec>
            <Spec label="OG — корешок справа (белый фон)" wide>
              <div className="relative aspect-[1200/630] w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-white">
                <svg viewBox="0 0 40 100" className="absolute right-0 top-0 h-full w-[16%]" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M10 0h30v22H10z" fill="#F0EAEC" />
                  <path d="M22 14h18v26H22z" fill="#A9C8DA" />
                  <path d="M4 34h36v20H4z" fill="#E09FB4" />
                  <path d="M16 50h24v26H16z" fill="#3B1523" />
                  <path d="M8 72h32v28H8z" fill="#A9C8DA" />
                </svg>
                <div className="absolute left-[7%] top-[10%]">
                  <img src={logoSrc()} alt="Klynt" className="h-9 w-auto" />
                  <p className="mt-6 max-w-[560px] text-[44px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">Know what&apos;s agreed.<br />See what&apos;s changed.</p>
                  <p className="mt-4 text-lg text-ink-faint">klynt.one</p>
                </div>
              </div>
            </Spec>
            <Spec label="Post square — 1080×1080 (вариант: узор по краям)">
              <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-lg border border-line bg-white">
                <div className="absolute left-0 top-0 h-full w-[34%]"><LayerArtwork side="left" /></div>
                <div className="absolute bottom-0 right-0 h-full w-[34%]"><LayerArtwork side="right" /></div>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <img src={logoSrc()} alt="Klynt" className="h-7 w-auto" />
                  <p className="mt-5 px-8 text-[26px] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">Decisions don&apos;t get lost anymore</p>
                </div>
              </div>
            </Spec>
            <Spec label="Post square — тёмный вариант (plane dark)">
              <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-lg border border-line bg-[#3B1523]">
                <svg viewBox="0 0 100 100" className="absolute bottom-0 w-full" preserveAspectRatio="none" aria-hidden="true">
                  <rect x="0" y="82" width="34" height="18" fill="#A9C8DA" />
                  <rect x="24" y="68" width="30" height="32" fill="#E09FB4" />
                  <rect x="52" y="76" width="26" height="24" fill="#F0EAEC" />
                  <rect x="72" y="60" width="28" height="40" fill="#A9C8DA" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <img src={logoSrc()} alt="Klynt" className="h-7 w-auto brightness-0 invert" />
                  <p className="mt-5 px-8 text-[26px] font-semibold leading-[1.1] tracking-[-0.02em] text-white">Decisions don&apos;t get lost anymore</p>
                </div>
              </div>
            </Spec>
          </div>
        </Section>

        {/* ==================== ICONS ==================== */}
        <Section id="icons" title="Иконки и аватары" note="Профильные значки — марк из klynt-mark.png. Круг = как кадрируют сети (X, Instagram, Telegram, LinkedIn); скруглённый квадрат = Slack, GitHub, app icon.">
          <p className="mb-3 text-[13px] font-semibold text-ink-secondary">Круг — варианты фона</p>
          <div className="flex flex-wrap gap-6">
            {[
              { bg: '#F0EAEC', label: 'plane light · рекомендуемый', invert: false, border: false },
              { bg: '#FFFFFF', label: 'white', invert: false, border: true },
              { bg: '#A9C8DA', label: 'plane ice', invert: false, border: false },
              { bg: '#E09FB4', label: 'plane pink', invert: false, border: false },
              { bg: '#3B1523', label: 'plane dark', invert: true, border: false },
              { bg: '#151A23', label: 'ink', invert: true, border: false },
            ].map((v) => (
              <div key={v.label}>
                <div className={`flex h-32 w-32 items-center justify-center rounded-full ${v.border ? 'border border-line' : ''}`} style={{ background: v.bg }}>
                  <img src={logoMarkSrc()} alt="" className={`h-[62%] w-[62%] ${v.invert ? 'brightness-0 invert' : ''}`} />
                </div>
                <p className="mt-2 w-32 text-center text-xs text-ink-faint">{v.label}</p>
              </div>
            ))}
          </div>

          <p className="mb-3 mt-10 text-[13px] font-semibold text-ink-secondary">Скруглённый квадрат — Slack / GitHub / app icon</p>
          <div className="flex flex-wrap gap-6">
            {[
              { bg: '#F0EAEC', label: 'plane light', invert: false },
              { bg: '#A9C8DA', label: 'plane ice', invert: false },
              { bg: '#3B1523', label: 'plane dark', invert: true },
            ].map((v) => (
              <div key={v.label}>
                <div className="flex h-32 w-32 items-center justify-center rounded-[22%]" style={{ background: v.bg }}>
                  <img src={logoMarkSrc()} alt="" className={`h-[58%] w-[58%] ${v.invert ? 'brightness-0 invert' : ''}`} />
                </div>
                <p className="mt-2 w-32 text-center text-xs text-ink-faint">{v.label}</p>
              </div>
            ))}
          </div>

          <p className="mb-3 mt-10 text-[13px] font-semibold text-ink-secondary">Читаемость на мелких размерах — 96 → 20px</p>
          <div className="flex items-end gap-6 rounded-card border border-line bg-white p-6">
            {[96, 64, 48, 32, 20].map((s) => (
              <div key={s}>
                <div className="flex items-center justify-center rounded-full" style={{ width: s, height: s, background: '#F0EAEC' }}>
                  <img src={logoMarkSrc()} alt="" style={{ width: '62%', height: '62%' }} />
                </div>
                <p className="mt-2 text-center text-xs text-ink-ghost" style={{ width: Math.max(s, 28) }}>{s}</p>
              </div>
            ))}
          </div>

          <p className="mb-3 mt-10 text-[13px] font-semibold text-ink-secondary">Favicon — боевые файлы в натуральном размере</p>
          <div className="flex items-end gap-8">
            <div>
              <img src="/favicon-16x16.png" alt="" width={16} height={16} />
              <p className="mt-2 text-xs text-ink-faint">favicon-16×16</p>
            </div>
            <div>
              <img src="/favicon-32x32.png" alt="" width={32} height={32} />
              <p className="mt-2 text-xs text-ink-faint">favicon-32×32</p>
            </div>
            <div>
              <img src="/favicon-32x32.png" alt="" width={32} height={32} className="h-16 w-16 [image-rendering:pixelated]" />
              <p className="mt-2 text-xs text-ink-faint">32 → ×4 для проверки пикселей</p>
            </div>
          </div>
        </Section>

        {/* ==================== EMAILS ==================== */}
        <Section id="emails" title="Письма" note="Реальный HTML из lib/send-*.ts (тот, что уходит через Resend). Фон #F0EAEC, белая карточка, чернильная кнопка.">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {EMAILS.map((e) => (
              <div key={e.title}>
                <iframe title={e.title} srcDoc={e.html} className="h-[440px] w-full rounded-card border border-line bg-white" />
                <p className="mt-2 text-xs text-ink-faint">{e.title}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-ink-ghost">Полная страница: <Link href="/email-study" className="underline decoration-ink-ghost underline-offset-4 hover:text-ink">/email-study</Link></p>
        </Section>

      </div>
    </main>
  )
}
