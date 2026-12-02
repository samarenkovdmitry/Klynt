'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RiArrowDownSLine, RiDashboardLine, RiPlugLine, RiSettings3Line } from '@remixicon/react';
import { createClient } from '@/lib/supabase/client';
import { signalRouteStart } from '@/components/RouteProgress';
import NewProjectModal from '@/components/NewProjectModal';
import Avatar from '@/components/Avatar';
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
  const [query, setQuery] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const projectMenu = useRef<HTMLDetailsElement>(null);
  const userMenu = useRef<HTMLDetailsElement>(null);
  const sourceMenu = useRef<HTMLDetailsElement>(null);
  const router = useRouter();
  const [connections, setConnections] = useState<NonNullable<NavigationProps['integrations']> | null>(null);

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
  const sourcesLabel = sources.length
    ? `${t('settings.sources')}: ${sources.map(source => `${SOURCE_NAMES[source.source] || source.source}${source.status !== 'active' ? ` (${t('nav.sourceIssue')})` : ''}`).join(', ')}`
    : sourceData === null ? t('settings.sources') : t('nav.connectSources');

  useEffect(() => {
    createClient().auth.getUser().then(({ data: { user } }) => setUserEmail(user?.email ?? null));
    const closeMenus = (event: PointerEvent | KeyboardEvent) => {
      for (const ref of [projectMenu, userMenu, sourceMenu]) {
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
    .sort((a, b) => Number(Boolean(a.is_demo) || a.name.startsWith('Sample ·')) - Number(Boolean(b.is_demo) || b.name.startsWith('Sample ·')))
    .filter(project => project.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const selectProject = (project: Project) => {
    if (projectMenu.current) projectMenu.current.open = false;
    if (onProjectChange) onProjectChange(project.id);
    else { signalRouteStart(); router.push(project.slug ? `/project/${project.slug}` : `/project?projectId=${project.id}`); }
  };
  const navClass = (active: boolean) =>
    `inline-flex h-9 min-w-9 items-center justify-center gap-2 rounded-lg px-2 text-sm transition-colors hover:bg-fill ${active ? 'bg-fill font-medium text-ink' : 'text-ink-secondary'}`;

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
      <header className="sticky top-0 z-40 w-full shrink-0 border-b border-line bg-white">
        <nav aria-label={t('nav.workspace')} className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-4 px-3 sm:gap-6 sm:px-8">
          <Link href={pageHref('/project')} className="shrink-0" aria-label="Klynt">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoMarkSrc()} alt="Klynt" className="h-7 w-7" />
          </Link>
          <details ref={projectMenu} className="group relative -ml-2 min-w-0" onToggle={event => {
            if (event.currentTarget.open) {
              setQuery('');
              if (userMenu.current) userMenu.current.open = false;
            }
          }}>
            <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg pl-3 pr-2 text-sm font-medium text-ink transition-colors hover:bg-fill focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">
              <span className="max-w-[32vw] truncate sm:max-w-[260px]">{selectedProject?.name || t('sidebar.projects')}</span>
              <RiArrowDownSLine size={15} className="shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
            </summary>
            <div
              aria-hidden="true"
              onPointerDown={() => { if (projectMenu.current) projectMenu.current.open = false }}
              className="fixed inset-0 z-40 hidden bg-black/30 group-open:max-sm:block group-open:max-sm:animate-[sheet-fade_.2s_ease-out]"
            />
            <div className="absolute left-0 top-full z-50 mt-2 w-[min(320px,calc(100vw-110px))] rounded-panel bg-white p-2 shadow-float max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:mt-0 max-sm:w-auto max-sm:animate-[sheet-up_.28s_cubic-bezier(.32,.72,0,1)] max-sm:p-3">
              <div aria-hidden="true" className="mx-auto mb-2 hidden h-1 w-9 rounded-full bg-line max-sm:block" />
              {(projects.length >= 8 || query.length > 0) && <input aria-label={t('nav.searchProjects')} placeholder={t('nav.searchProjects')} value={query}
                onChange={event => setQuery(event.target.value)}
                className="mb-2 w-full rounded-lg border border-line bg-fill-soft px-3 py-2 text-sm outline-none focus:border-ink-muted" />}
              <div className="max-h-[50vh] overflow-y-auto">
                {loading && projects.length === 0 && <div className="skeleton-shimmer m-2 h-8 rounded" />}
                {visibleProjects.map(project => (
                  <button key={project.id} onClick={() => selectProject(project)} aria-current={project.id === selectedProjectId ? 'page' : undefined}
                    className={`flex min-h-10 w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-fill focus-visible:bg-fill focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600 ${project.id === selectedProjectId ? 'bg-fill-soft font-semibold text-ink' : 'text-ink-secondary'}`}>
                    <span className="min-w-0 flex-1 truncate">{project.name}</span>
                    {!!project.unresolved_count && (
                      <span className="shrink-0 text-xs font-normal tabular-nums text-ink-faint"
                        title={t('dashboard.needsAttentionCount', { count: project.unresolved_count })}>
                        <span aria-hidden="true">{project.unresolved_count}</span>
                        <span className="sr-only">{t('dashboard.needsAttentionCount', { count: project.unresolved_count })}</span>
                      </span>
                    )}
                  </button>
                ))}
                {!loading && visibleProjects.length === 0 && <p className="px-3 py-4 text-xs text-ink-muted">{t('nav.noProjects')}</p>}
              </div>
              <div className="mt-2">
                <button onClick={() => { if (projectMenu.current) projectMenu.current.open = false; setCreateOpen(true); }}
                  className="flex min-h-10 w-full items-center justify-center rounded-lg bg-fill px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-line focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600">
                  {t('sidebar.newProject')}
                </button>
              </div>
            </div>
          </details>
          <nav aria-label={t('nav.projectSections')} className="hidden items-center gap-1 md:flex">
            {([
              ['project', '/project', t('nav.dashboard')],
              ['integrations', '/integrations', t('nav.sources')],
              ['settings', '/settings', t('settings.title')],
            ] as const).map(([key, href, label]) => (
              <Link key={key} href={pageHref(href)} aria-current={activeItem === key ? 'page' : undefined}
                className={`${navClass(activeItem === key)} px-3`}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
            {selectedProjectId && (
              sources.length ? (
                <details ref={sourceMenu} className="group relative" onToggle={event => {
                  if (event.currentTarget.open) {
                    if (projectMenu.current) projectMenu.current.open = false;
                    if (userMenu.current) userMenu.current.open = false;
                  }
                }}>
                  <summary className={`relative cursor-pointer list-none [&::-webkit-details-marker]:hidden ${navClass(false)}`} aria-label={sourcesLabel} title={sourcesLabel}>
                    <span className="flex items-center gap-2" aria-hidden="true">
                      {sources.slice(0, 3).map(({ source }) => (
                        <span key={source} className="flex h-6 w-6 items-center justify-center">{sourceGlyph(source)}</span>
                      ))}
                    </span>
                    {sources.length > 3 && <span aria-hidden="true">+{sources.length - 3}</span>}
                    {hasSourceIssue && <span className="sr-only">{t('nav.sourceIssue')}</span>}
                  </summary>
                  <div
                    aria-hidden="true"
                    onPointerDown={() => { if (sourceMenu.current) sourceMenu.current.open = false }}
                    className="fixed inset-0 z-40 hidden bg-black/30 group-open:max-sm:block group-open:max-sm:animate-[sheet-fade_.2s_ease-out]"
                  />
                  <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-panel bg-white p-2 shadow-float max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:mt-0 max-sm:w-auto max-sm:animate-[sheet-up_.28s_cubic-bezier(.32,.72,0,1)] max-sm:p-3">
                    <div aria-hidden="true" className="mx-auto mb-2 hidden h-1 w-9 rounded-full bg-line max-sm:block" />
                    {sources.map(connection => (
                      <div key={connection.source} className="flex items-center gap-2.5 rounded-lg px-3 py-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center">{sourceGlyph(connection.source)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-ink">{SOURCE_NAMES[connection.source] || connection.source}</p>
                          <p className={`text-xs ${connection.status !== 'active' ? 'text-amber-700' : 'text-ink-muted'}`}>
                            {connection.status !== 'active'
                              ? t('nav.sourceIssue')
                              : <>{t('integrations.connected')}<span className="mx-1" aria-hidden="true">·</span>{t('integrations.lastSync')} {formatRelative(connection.last_sync_at)}</>}
                          </p>
                        </div>
                        <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${connection.status !== 'active' ? 'bg-amber-500' : 'bg-green-500'}`} />
                      </div>
                    ))}
                    <div className="mt-2">
                      <Link href={pageHref('/integrations')}
                        onClick={() => { if (sourceMenu.current) sourceMenu.current.open = false; }}
                        className="flex min-h-10 w-full items-center justify-center rounded-lg bg-fill px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-line focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600">
                        {t('nav.manageSources')}
                      </Link>
                    </div>
                  </div>
                </details>
              ) : (
                <Link href={pageHref('/integrations')} className={`relative ${navClass(false)} pl-2.5 pr-3`} aria-label={sourcesLabel} title={sourcesLabel}>
                  <RiPlugLine size={18} /><span className="hidden md:inline">{sourceData === null ? t('settings.sources') : t('nav.connectSources')}</span>
                </Link>
              )
            )}
            {userEmail && (
              <details ref={userMenu} className="group relative" onToggle={event => {
                if (event.currentTarget.open && projectMenu.current) projectMenu.current.open = false;
              }}>
                <summary aria-label={t('nav.account')} className="flex h-9 w-9 cursor-pointer list-none rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">
                  <Avatar name={userEmail} email={userEmail} className="text-[10px]" />
                </summary>
                <div
                  aria-hidden="true"
                  onPointerDown={() => { if (userMenu.current) userMenu.current.open = false }}
                  className="fixed inset-0 z-40 hidden bg-black/30 group-open:max-sm:block group-open:max-sm:animate-[sheet-fade_.2s_ease-out]"
                />
                <div className="absolute right-0 top-full z-50 mt-3 w-64 rounded-panel bg-white p-2 shadow-float max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:mt-0 max-sm:w-auto max-sm:animate-[sheet-up_.28s_cubic-bezier(.32,.72,0,1)] max-sm:p-3">
                  <div aria-hidden="true" className="mx-auto mb-2 hidden h-1 w-9 rounded-full bg-line max-sm:block" />
                  <p className="truncate px-3 py-2 text-xs text-ink-muted">{userEmail}</p>
                  <button onClick={async () => { await createClient().auth.signOut(); signalRouteStart(); router.push('/login'); }}
                    className="mt-2 flex min-h-10 w-full items-center justify-center rounded-lg bg-fill px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-line focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600">
                    {t('sidebar.logout')}
                  </button>
                </div>
              </details>
            )}
          </div>
        </nav>
      </header>
      {/* Bottom tab bar — thumb-reachable nav on small screens */}
      <style>{'@media (max-width: 767px){ body{ padding-bottom: calc(60px + env(safe-area-inset-bottom)); } }'}</style>
      <nav aria-label={t('nav.projectSections')} className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {([
          ['project', '/project', t('nav.dashboard'), <RiDashboardLine key="i" size={21} />],
          ['integrations', '/integrations', t('nav.sources'), <RiPlugLine key="i" size={21} />],
          ['settings', '/settings', t('settings.title'), <RiSettings3Line key="i" size={21} />],
        ] as const).map(([key, href, label, icon]) => (
          <Link key={key} href={pageHref(href)} aria-current={activeItem === key ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition-colors ${activeItem === key ? 'font-medium text-ink' : 'text-ink-faint'}`}>
            {icon}
            {label}
          </Link>
        ))}
      </nav>
      <NewProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
