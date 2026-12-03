import type { Metadata } from 'next'
import Link from 'next/link'

// Index of side pages: variant studies for design decisions + dead routes
// left over from past experiments. Safe to delete together with the studies.

export const metadata: Metadata = {
  title: 'Klynt — Lab index',
  robots: { index: false, follow: false },
}

const STUDIES: { href: string; name: string; desc: string }[] = [
  { href: '/design-system', name: 'Design system', desc: 'Токены, артворки, обложки (OG-варианты), иконки, письма' },
  { href: '/cover-study', name: 'Cover study', desc: 'Концепты обложек для соцформатов — 9 вариантов' },
  { href: '/x-study', name: 'X cover study', desc: 'Обложка профиля X 1500×500 — 14 вариантов a–n' },
  { href: '/brand-study', name: 'Brand study', desc: 'Бренд-знаки и композиции' },
  { href: '/palette-study', name: 'Palette study', desc: 'Палитры' },
  { href: '/font-study', name: 'Font study', desc: 'Display-шрифты для заголовков' },
  { href: '/fonts', name: 'Fonts', desc: 'Сравнение шрифтов на живом макете' },
  { href: '/story-study', name: 'Story study', desc: 'Story-блоки лендинга' },
  { href: '/cta-study', name: 'CTA study', desc: 'Эмблемы и ассеты для CTA' },
  { href: '/asset-study', name: 'Asset study', desc: 'Ассеты пустых и системных состояний (конверт magic-link и др.)' },
  { href: '/email-study', name: 'Email study', desc: 'Варианты писем' },
  { href: '/clear-study', name: 'Clear study', desc: 'Метка «всё чисто» для пустой ленты' },
  { href: '/error-study', name: 'Error study', desc: 'Метки экранов ошибок (404 и т.п.)' },
]

const DEAD: { href: string; name: string; status: string }[] = [
  { href: '/v2', name: '/v2', status: 'Редирект на / — лендинг переехал в корень. Удалить роут и запись в middleware после переходного периода' },
  { href: '/audit-preview', name: '/audit-preview', status: 'Файла нет — остались записи в middleware PUBLIC_PATHS и robots disallow' },
  { href: '/preview-loading', name: '/preview-loading', status: 'Файла нет — осталась запись в robots disallow' },
]

function Row({ href, name, desc }: { href: string; name: string; desc: string }) {
  return (
    <Link
      href={href}
      className="group flex items-baseline justify-between gap-4 border-t border-line-soft py-3 transition-colors hover:bg-fill/60 -mx-3 px-3 rounded-lg"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink group-hover:underline underline-offset-4">{name}</span>
        <span className="block text-xs text-ink-faint">{desc}</span>
      </span>
      <span className="shrink-0 font-mono text-xs text-ink-faint">{href}</span>
    </Link>
  )
}

export default function LabIndex() {
  return (
    <div className="min-h-screen bg-white px-5 py-8">
      <div className="mx-auto w-full max-w-3xl">
        <p className="font-mono text-xs text-ink-faint">Klynt / Lab</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Побочные страницы</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Стади-страницы для выбора вариантов и мёртвые роуты. Когда решения приняты — список внизу можно чистить,
          заодно убрать записи из <code className="rounded bg-fill px-1 text-[12px]">middleware.ts</code> и{' '}
          <code className="rounded bg-fill px-1 text-[12px]">robots.ts</code>.
        </p>

        <h2 className="mt-10 text-sm font-semibold uppercase tracking-wide text-ink-faint">
          Стади ({STUDIES.length})
        </h2>
        <div className="mt-2">
          {STUDIES.map((s) => <Row key={s.href} {...s} />)}
        </div>

        <h2 className="mt-10 text-sm font-semibold uppercase tracking-wide text-ink-faint">
          Мёртвые роуты ({DEAD.length})
        </h2>
        <div className="mt-2">
          {DEAD.map((s) => <Row key={s.href} href={s.href} name={s.name} desc={s.status} />)}
        </div>

        <p className="mt-10 border-t border-line pt-4 text-xs text-ink-faint">
          Продуктовые страницы: / · /login · /register · /project · /settings · /integrations · /terms · /privacy · /security · /invite/[token]
        </p>
      </div>
    </div>
  )
}
