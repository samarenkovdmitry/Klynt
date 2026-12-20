'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RiArrowDownSLine, RiArrowLeftSLine, RiPlugLine, RiSettingsLine } from '@remixicon/react';
import { createClient } from '@/lib/supabase/client';
import { signalRouteStart } from '@/components/RouteProgress';
import NewProjectModal from '@/components/NewProjectModal';
import { FigmaIcon, SlackIcon, LinearIcon, TelegramIcon } from '@/components/icons/BrandIcons';
import { t, tp } from '@/lib/i18n';
import { logoMarkSrc } from '@/lib/market';
import { siGoogledocs, siNotion } from 'simple-icons';

interface Project {
  id: string;
  name: string;
  slug?: string;
  unresolved_count?: number;
  is_demo?: boolean;
}

interface NavigationProps {
  projects: Project[];
  selectedProjectId: string | null;
  activeItem: 'project' | 'integrations' | 'settings';
  onProjectChange?: (projectId: string) => void;
  loading?: boolean;
  integrations?: { project_id: string; source: string; status: string; last_sync_at?: string | null }[];
}

const SOURCE_NAMES: Record<string, string> = { slack: 'Slack', figma: 'Figma', linear: 'Linear', telegram: 'Telegram', gdocs: 'Google Docs', notion: 'Notion' };

export default function TopNavigation({ projects, selectedProjectId, activeItem, onProjectChange, loading, integrations }: NavigationProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [sourceMenuOpen, setSourceMenuOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const projectMenu = useRef<HTMLDetailsElement>(null);
  const sourceMenu = useRef<HTMLDetailsElement>(null);
  const router = useRouter();
  const [connections, setConnections] = useState<NonNullable<NavigationProps['integrations']> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (integrations !== undefined) return;
    const controller = new AbortController();
    fetch('/api/integrations', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Unable to load sources');
        return response.json();
      })
      .then(data => setConnections(data.integrations))
      .catch(() => { /* Unknown connections must not be presented as disconnected. */ });
    return () => controller.abort();
  }, [integrations]);

  const sourceData = integrations ?? connections;
  const sources = [...new Map((sourceData ?? [])
    .filter(connection => connection.project_id === selectedProjectId)
    .map(connection => [connection.source, connection])).values()];
  const hasSourceIssue = sources.some(source => source.status !== 'active');

  useEffect(() => {
    createClient().auth.getUser().then(({ data: { user } }) => setUserEmail(user?.email ?? null));
    const closeMenus = (event: PointerEvent | KeyboardEvent) => {
      for (const ref of [projectMenu, sourceMenu]) {
        const menu = ref.current;
        if (!menu?.open) continue;
        if (event instanceof KeyboardEvent) {
          if (event.key === 'Escape') {
            menu.open = false;
            menu.querySelector('summary')?.focus();
          }
        } else if (!menu.contains(event.target as Node)) {
          menu.open = false;
        }
      }
    };
    document.addEventListener('pointerdown', closeMenus);
    document.addEventListener('keydown', closeMenus);
    return () => {
      document.removeEventListener('pointerdown', closeMenus);
      document.removeEventListener('keydown', closeMenus);
    };
  }, []);

  const selectedProject = projects.find(project => project.id === selectedProjectId);
  const pageHref = (path: string) => {
    if (path === '/project' && selectedProject?.slug) return `/project/${selectedProject.slug}`;
    return selectedProjectId ? `${path}?projectId=${selectedProjectId}` : path;
  };
  const visibleProjects = [...projects]
    .sort((a, b) =>
      (b.unresolved_count || 0) - (a.unresolved_count || 0)
      || Number(Boolean(a.is_demo) || a.name.startsWith('Sample ·')) - Number(Boolean(b.is_demo) || b.name.startsWith('Sample ·')));
  const selectProject = (project: Project) => {
    if (projectMenu.current) projectMenu.current.open = false;
    if (onProjectChange) onProjectChange(project.id);
    else { signalRouteStart(); router.push(project.slug ? `/project/${project.slug}` : `/project?projectId=${project.id}`); }
  };
  const navClass = (active: boolean) =>
    `inline-flex h-9 min-w-9 items-center justify-center gap-2 rounded-full px-2 text-sm transition-colors hover:bg-black/[0.06] ${active ? 'bg-black/[0.06] font-medium text-ink' : 'text-ink-secondary'}`;

  const formatRelative = (date?: string | null) => {
    if (!date) return t('integrations.never');
    const m = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
    if (m < 1) return t('integrations.justNow');
    if (m < 60) return `${m} ${tp(m, 'plural.minAgo')}`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} ${tp(h, 'plural.hAgo')}`;
    const d = Math.floor(h / 24);
    return `${d} ${tp(d, 'plural.dAgo')}`;
  };

  const sourceGlyph = (source: string, size = 18) => (
    source === 'figma' ? <FigmaIcon size={size} /> : source === 'slack' ? <SlackIcon size={size} /> : source === 'linear' ? <LinearIcon size={size} /> : source === 'telegram' ? <TelegramIcon size={size} /> : source === 'gdocs' || source === 'notion' ? (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={`#${source === 'gdocs' ? siGoogledocs.hex : siNotion.hex}`}>
        <path d={source === 'gdocs' ? siGoogledocs.path : siNotion.path} />
      </svg>
    ) : <RiPlugLine size={size} />
  );

  return (
    <>
      <header className={`sticky top-0 z-40 w-full shrink-0 transition-colors ${scrolled ? 'bg-white/80 backdrop-blur-md' : 'bg-transparent'}`}>
        <nav aria-label={t('nav.workspace')} className="grid h-16 w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center justify-self-start">
          <Link href={pageHref('/project')} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-line-strong" aria-label={`Klynt — ${t('nav.dashboard')}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoMarkSrc()} alt="Klynt" className="h-6 w-6" />
          </Link>
          {activeItem !== 'project' && selectedProjectId && (
            <Link href={pageHref('/project')} aria-label={t('nav.backToProject')} title={t('nav.backToProject')}
              className="ml-1 inline-flex h-10 shrink-0 items-center gap-1 rounded-full pl-2 pr-3.5 text-sm text-ink-secondary transition-colors hover:bg-black/[0.06] hover:text-ink">
              <RiArrowLeftSLine size={17} aria-hidden="true" />
              <span className="max-sm:hidden">{t('nav.backToProject')}</span>
            </Link>
          )}
          </div>
          <div className="flex min-w-0 items-center justify-self-center">
          <details ref={projectMenu} className="group relative min-w-0" onToggle={event => setProjectMenuOpen(event.currentTarget.open)}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-full pl-3.5 pr-2.5 text-base font-medium text-ink outline-none transition-colors hover:bg-black/[0.06] focus-visible:bg-black/[0.06] [&::-webkit-details-marker]:hidden">
              <span className="max-w-[50vw] truncate sm:max-w-[360px]">{selectedProject?.name || t('sidebar.projects')}</span>
              <RiArrowDownSLine size={17} className="shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
            </summary>
            {projectMenuOpen && (
            <>
            <div
              aria-hidden="true"
              onPointerDown={() => { if (projectMenu.current) projectMenu.current.open = false }}
              className="fixed inset-0 z-40 hidden bg-black/30 max-sm:block max-sm:animate-[sheet-fade_.2s_ease-out]"
            />
            <div className="absolute left-1/2 top-full z-50 mt-2 w-80 -translate-x-1/2 rounded-panel bg-white p-2 shadow-float sm:animate-[menu-pop_.18s_cubic-bezier(.32,.72,0,1)] max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:mt-0 max-sm:w-auto max-sm:translate-x-0 max-sm:animate-[sheet-up_.28s_cubic-bezier(.32,.72,0,1)] max-sm:p-3">
              <div aria-hidden="true" className="mx-auto mb-2 hidden h-1 w-9 rounded-full bg-line max-sm:block" />
              <div className="max-h-[120px] overflow-y-auto">
                {loading && projects.length === 0 && <div className="skeleton-shimmer m-2 h-8 rounded" />}
                {visibleProjects.map(project => (
                  <button key={project.id} onClick={() => selectProject(project)} aria-current={project.id === selectedProjectId ? 'page' : undefined}
                    className={`flex min-h-10 w-full items-center gap-2 rounded-full px-3 py-2.5 text-left text-sm transition-colors hover:bg-fill focus-visible:bg-fill focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line-strong ${project.id === selectedProjectId ? 'font-semibold text-ink' : 'text-ink-secondary'}`}>
                    <span className="min-w-0 flex-1 truncate">{project.name}</span>
                    {!!project.unresolved_count && (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-black/[0.07] px-1.5 text-[11px] font-medium leading-none tabular-nums text-ink-secondary"
                        title={t('dashboard.needsAttentionCount', { count: project.unresolved_count })}>
                        <span aria-hidden="true">{project.unresolved_count}</span>
                        <span className="sr-only">{t('dashboard.needsAttentionCount', { count: project.unresolved_count })}</span>
                      </span>
                    )}
                  </button>
                ))}
                {!loading && visibleProjects.length === 0 && <p className="px-3 py-4 text-xs text-ink-muted">{t('nav.noProjects')}</p>}
              </div>
              <div className="mt-1.5 border-t border-line-soft pt-2.5">
                <button onClick={() => { if (projectMenu.current) projectMenu.current.open = false; setCreateOpen(true); }}
                  className="flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--accent)] px-3 py-2.5 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line-strong">
                  {t('sidebar.newProject')}
                </button>
              </div>
            </div>
            </>
            )}
          </details>
          </div>
          <div className="flex items-center justify-self-end">
            {(() => {
              const latestSyncAt = (sourceData || []).reduce<string | null>(
                (acc, c) => (c.last_sync_at && (!acc || c.last_sync_at > acc) ? c.last_sync_at : acc), null);
              return latestSyncAt ? (
                <span className="mr-3.5 text-xs text-ink-faint max-sm:hidden" aria-hidden="true">
                  {t('integrations.synced')} {formatRelative(latestSyncAt)}
                </span>
              ) : null;
            })()}
            <details ref={sourceMenu} className="group relative" onToggle={event => {
              setSourceMenuOpen(event.currentTarget.open);
              if (event.currentTarget.open && projectMenu.current) projectMenu.current.open = false;
            }}>
              <summary className="relative flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full outline-none transition duration-150 active:scale-[0.95] hover:bg-black/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-line-strong [&::-webkit-details-marker]:hidden" aria-label={t('nav.projectSettings')} title={t('nav.projectSettings')}>
                <RiSettingsLine size={22} className="text-ink" aria-hidden="true" />
                {hasSourceIssue && <span aria-hidden="true" className="absolute right-1 top-1 h-2 w-2 rounded-full bg-status-wait-dot" />}
                {hasSourceIssue && <span className="sr-only">{t('nav.sourceIssue')}</span>}
              </summary>
              {sourceMenuOpen && (
              <>
              <div
                aria-hidden="true"
                onPointerDown={() => { if (sourceMenu.current) sourceMenu.current.open = false }}
                className="fixed inset-0 z-40 hidden bg-black/30 max-sm:block max-sm:animate-[sheet-fade_.2s_ease-out]"
              />
              <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-panel bg-white p-2 shadow-float sm:animate-[menu-pop_.18s_cubic-bezier(.32,.72,0,1)] max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:mt-0 max-sm:w-auto max-sm:animate-[sheet-up_.28s_cubic-bezier(.32,.72,0,1)] max-sm:p-3">
                <div aria-hidden="true" className="mx-auto mb-2 hidden h-1 w-9 rounded-full bg-line max-sm:block" />
                {selectedProjectId && (
                  sources.length ? (
                    <>
                      <p className="px-3 pb-1 pt-1.5 text-xs font-medium text-ink-faint">{t('settings.sources')}</p>
                      {sources.map(connection => (
                        <div key={connection.source} className="flex items-center gap-2.5 rounded-xl px-3 py-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center">{sourceGlyph(connection.source)}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-ink">{SOURCE_NAMES[connection.source] || connection.source}</p>
                            <p className={`text-xs ${connection.status !== 'active' ? 'text-status-wait' : 'text-ink-muted'}`}>
                              {connection.status !== 'active'
                                ? t('nav.sourceIssue')
                                : connection.last_sync_at
                                  ? <>{t('integrations.synced')} {formatRelative(connection.last_sync_at)}</>
                                  : t('integrations.notSynced')}
                            </p>
                          </div>
                          <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${connection.status !== 'active' ? 'bg-status-wait-dot' : 'bg-status-ok-dot'}`} />
                        </div>
                      ))}
                      <Link href={pageHref('/integrations')}
                        onClick={() => { if (sourceMenu.current) sourceMenu.current.open = false; }}
                        className="mt-1 flex min-h-10 w-full items-center rounded-full px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-fill hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line-strong">
                        {t('nav.manageSources')}
                      </Link>
                    </>
                  ) : (
                    <Link href={pageHref('/integrations')}
                      onClick={() => { if (sourceMenu.current) sourceMenu.current.open = false; }}
                      className="flex min-h-10 w-full items-center gap-2.5 rounded-full px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-fill focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line-strong">
                      <RiPlugLine size={16} className="text-ink-muted" aria-hidden="true" />
                      {sourceData === null ? t('settings.sources') : t('nav.connectSources')}
                    </Link>
                  )
                )}
                {selectedProjectId && (
                  <div className="mt-1 border-t border-line-soft pt-1">
                    <Link href={pageHref('/settings')} aria-current={activeItem === 'settings' ? 'page' : undefined}
                      onClick={() => { if (sourceMenu.current) sourceMenu.current.open = false; }}
                      className="flex min-h-10 w-full items-center rounded-full px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-fill hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line-strong">
                      {t('nav.projectSettings')}
                    </Link>
                  </div>
                )}
                {userEmail && (
                  <div className="mt-1 border-t border-line-soft pt-1">
                    <p className="truncate px-3 py-1.5 text-xs text-ink-faint">{userEmail}</p>
                    <button onClick={async () => { await createClient().auth.signOut(); signalRouteStart(); router.push('/login'); }}
                      className="flex min-h-10 w-full items-center rounded-full px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-fill hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line-strong">
                      {t('sidebar.logout')}
                    </button>
                  </div>
                )}
              </div>
              </>
              )}
            </details>
          </div>
        </nav>
      </header>
      <NewProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
