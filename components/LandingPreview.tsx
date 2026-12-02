import {
  RiArrowDownSLine,
  RiCheckLine,
  RiErrorWarningLine,
  RiInformationLine,
  RiMoreLine,
  RiProhibitedLine,
  RiQuestionLine,
  RiTimeLine,
} from '@remixicon/react';

import { FigmaIcon, LinearIcon, SlackIcon, TelegramIcon } from '@/components/icons/BrandIcons';
import Avatar from '@/components/Avatar';
import { t } from '@/lib/i18n';
import { logoMarkSrc } from '@/lib/market';

type SourceIcon = 'figma' | 'slack' | 'telegram';

function SourceGlyph({ source, size }: { source: SourceIcon; size: number }) {
  if (source === 'figma') return <FigmaIcon size={size} />;
  if (source === 'telegram') return <TelegramIcon size={size} />;
  return <SlackIcon size={size} />;
}

function MockSectionHeader({ title, right, caps = true }: { title: string; right?: React.ReactNode; caps?: boolean }) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className={caps
          ? 'text-xs font-semibold uppercase tracking-wider text-ink-faint'
          : 'text-[13px] font-semibold text-ink-secondary'
        }>{title}</h2>
        {right}
      </div>
    </div>
  );
}

type StatusKey = 'approved' | 'inProgress' | 'needsDecision' | 'disputed' | 'outOfScope';

// Mirrors the dashboard's status palette (decision states, not events).
const STATUS_COLORS: Record<StatusKey, { bar: string; pill: string }> = {
  approved: { bar: 'bg-emerald-400', pill: 'bg-emerald-100 text-emerald-800' },
  inProgress: { bar: 'bg-blue-400', pill: 'bg-blue-100 text-blue-800' },
  needsDecision: { bar: 'bg-amber-400', pill: 'bg-amber-100 text-amber-800' },
  disputed: { bar: 'bg-rose-400', pill: 'bg-rose-100 text-rose-800' },
  outOfScope: { bar: 'bg-line-strong', pill: 'bg-fill text-ink-secondary' },
};

const STATUS_ICONS: Record<StatusKey, React.ReactNode> = {
  approved: <RiCheckLine size={13} />,
  inProgress: <RiTimeLine size={13} />,
  needsDecision: <RiQuestionLine size={13} />,
  disputed: <RiErrorWarningLine size={13} />,
  outOfScope: <RiProhibitedLine size={13} />,
};

function FactCard({
  subject,
  status,
  summary,
}: {
  subject: string;
  status: StatusKey;
  summary?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-card border border-line bg-white p-4">
      <p className="text-[15px] font-semibold leading-snug text-ink">{subject}</p>
      <p className="mt-2">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[status].pill}`}>
          {STATUS_ICONS[status]}
          {t(`status.${status}`)}
        </span>
      </p>
      {summary && <p className="mt-2.5 line-clamp-2 text-xs leading-[1.5] text-ink-muted">{summary}</p>}
    </div>
  );
}

function LatestEvent({
  ago,
  title,
  meta,
  author,
  source,
}: {
  ago: string;
  title: string;
  meta: string;
  author: string;
  source: SourceIcon;
}) {
  return (
    <div className="flex items-baseline gap-3 py-2">
      <span className="w-14 flex-shrink-0 text-xs tabular-nums text-ink-faint">{ago}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{title}</p>
        <p className="mt-0.5 truncate text-xs text-ink-muted">{meta}</p>
      </div>
      <span className="flex flex-shrink-0 items-center gap-2.5 text-xs text-ink-faint">
        {author}
        <SourceGlyph source={source} size={14} />
      </span>
    </div>
  );
}

export default function LandingPreview({ className = '' }: { className?: string }) {
  const msgSource: SourceIcon = 'slack';
  return (
    <div className={`pointer-events-none select-none overflow-hidden rounded-panel border border-line bg-white ${className}`}>
      <div className="flex h-[680px] flex-col bg-app-bg">
        <header className="flex h-12 w-full flex-shrink-0 items-center gap-5 border-b border-line bg-white px-6">
          <img src={logoMarkSrc()} alt="Klynt" className="h-5 w-5" />
          <span className="-ml-2 flex min-h-9 items-center gap-1.5 rounded-lg pl-3 pr-2 text-sm font-medium text-ink">
            {t('preview.p4')}
            <RiArrowDownSLine size={15} className="shrink-0 text-ink-faint" />
          </span>
          <span className="flex items-center gap-1 text-sm">
            <span className="rounded-lg bg-fill px-3 py-1.5 font-medium text-ink">{t('nav.dashboard')}</span>
            <span className="px-3 py-1.5 text-ink-secondary">{t('nav.sources')}</span>
            <span className="px-3 py-1.5 text-ink-secondary">{t('settings.title')}</span>
          </span>
          <div className="ml-auto flex items-center gap-5">
            <span className="flex items-center gap-2.5">
              <FigmaIcon size={14} />
              <SlackIcon size={14} />
              <TelegramIcon size={14} />
              <LinearIcon size={14} />
            </span>
            <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full">
              <Avatar name="demo@klynt.one" email="demo@klynt.one" className="text-[9px]" />
            </span>
          </div>
        </header>

        <main className="relative w-full flex-1 overflow-hidden px-7 py-6">
          <div className="grid grid-cols-12 gap-8">
            <div className="order-1 col-span-8 flex flex-col gap-5">
              <div className="-mb-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <h1 className="min-w-0 text-[28px] font-bold tracking-tight text-ink">{t('preview.p4')}</h1>
              <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-ghost">
                <RiInformationLine size={18} />
              </span>
            </div>
              </div>

              <section>
                <div className="mb-8 flex items-center gap-3">
                  <div role="group" className="flex h-3 min-w-0 flex-1 overflow-visible rounded-full bg-fill">
                    {([['approved', 7], ['inProgress', 3], ['needsDecision', 2], ['disputed', 3], ['outOfScope', 1]] as const).map(([k, n]) => (
                      <span key={k}
                        className={`${STATUS_COLORS[k].bar} opacity-90 first:rounded-l-full last:rounded-r-full`}
                        style={{ flexGrow: n }} />
                    ))}
                  </div>
                  <span className="shrink-0 rounded-lg bg-fill px-2.5 py-1 text-xs font-medium text-ink">
                    {t('dashboard.allAreas')}<span className="ml-1.5 text-ink-faint">16</span>
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-5">
                  <FactCard
                    subject={t('preview.card6.subject')}
                    status="approved"
                    summary={t('preview.card6.summary')}
                  />
                  <FactCard
                    subject={t('preview.card8.subject')}
                    status="approved"
                    summary={t('preview.card8.summary')}
                  />
                  <FactCard
                    subject={t('preview.card10.subject')}
                    status="inProgress"
                    summary={t('preview.card10.summary')}
                  />
                  <FactCard
                    subject={t('preview.card3.subject')}
                    status="needsDecision"
                    summary={t('preview.card3.summary')}
                  />
                  <FactCard
                    subject={t('preview.card4.subject')}
                    status="disputed"
                    summary={t('preview.card4.summary')}
                  />
                  <FactCard
                    subject={t('preview.card2.subject')}
                    status="disputed"
                    summary={t('preview.card2.summary')}
                  />
                </div>
              </section>

              <section className="mt-6">
                <div className="mb-3 flex h-7 items-center justify-between gap-4">
                  <div className="flex items-baseline gap-5">
                    <span className="text-base font-semibold text-ink">
                      {t('dashboard.activity.unread')}
                      <span className="ml-1.5 font-normal text-ink-faint">2</span>
                    </span>
                    <span className="text-base font-semibold text-ink-faint">{t('dashboard.activity.all')}</span>
                  </div>
                  <span className="text-xs text-ink-faint">{t('dashboard.markRead')}</span>
                </div>
                <div className="divide-y divide-line-soft">
                  <LatestEvent
                    ago={t('preview.agoJustNow')}
                    title={t('preview.eventRemove.title')}
                    meta={t('preview.eventRemove.meta')}
                    author={t('preview.actor3')}
                    source={msgSource}
                  />
                  <LatestEvent
                    ago={t('preview.ago2d')}
                    title={t('preview.event2.title')}
                    meta={t('preview.event2.meta')}
                    author={t('preview.actor1')}
                    source={msgSource}
                  />
                </div>
              </section>
            </div>

            <div className="order-2 col-span-4">
              <section>
                <MockSectionHeader title={t('dashboard.needsAttentionCount', { count: 2 })} caps={false} />
                <div className="space-y-4">
                  <div className="rounded-card border border-line bg-white p-5 pb-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[15px] font-semibold leading-snug text-ink">{t('preview.card4.subject')}</p>
                      <RiMoreLine size={17} className="shrink-0 text-ink-faint" />
                    </div>
                    <p className="mt-2 text-[13px] leading-[1.6] text-ink-secondary">
                      {t('preview.conflictDark.text')}
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-faint">
                      <SlackIcon size={14} />
                      <span className="text-ink-muted">{t('preview.actor3')}</span>
                      <span aria-hidden="true" className="-mx-0.5">·</span>
                      {t('preview.ago13d')}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="inline-flex min-h-8 items-center rounded-lg border border-line px-2.5 py-1 text-[13px] font-medium text-ink-secondary">{t('decisionAction.excludeScope')}</span>
                      <span className="inline-flex min-h-8 items-center rounded-lg border border-line px-2.5 py-1 text-[13px] font-medium text-ink-secondary">{t('decisionAction.keepCurrent')}</span>
                    </div>
                  </div>

                  <div className="rounded-card border border-line bg-white p-5 pb-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[15px] font-semibold leading-snug text-ink">{t('preview.card2.subject')}</p>
                      <RiMoreLine size={17} className="shrink-0 text-ink-faint" />
                    </div>
                    <p className="mt-2 text-[13px] leading-[1.6] text-ink-secondary">
                      {t('preview.conflict1.text')}
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-faint">
                      <SlackIcon size={14} />
                      <span className="text-ink-muted">{t('preview.actor1')}</span>
                      <span aria-hidden="true" className="-mx-0.5">·</span>
                      {t('preview.ago6d')}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="inline-flex min-h-8 items-center rounded-lg border border-line px-2.5 py-1 text-[13px] font-medium text-ink-secondary">{t('decisionAction.includeScope')}</span>
                      <span className="inline-flex min-h-8 items-center rounded-lg border border-line px-2.5 py-1 text-[13px] font-medium text-ink-secondary">{t('decisionAction.keepCurrent')}</span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
