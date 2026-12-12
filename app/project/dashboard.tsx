'use client';

import { useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import TopNavigation from '@/components/TopNavigation';
import AppFooter from '@/components/AppFooter';
import NewProjectModal from '@/components/NewProjectModal';
import DecisionsToRevisit from '@/components/DecisionsToRevisit';
import { signalRouteStart } from '@/components/RouteProgress';
import { FigmaIcon, SlackIcon, LinearIcon, TelegramIcon } from '@/components/icons/BrandIcons';
import { emojify } from 'node-emoji';
import { t, tp } from '@/lib/i18n';
import { conflictActions } from '@/lib/conflict-actions';
import { getEnabledConnectors } from '@/lib/market';
import {
  RiArrowRightLine,
  RiArrowRightSLine,
  RiArrowRightUpLine,
  RiArrowDownSLine,
  RiArrowUpSLine,


  RiCheckLine,
  RiFileTextLine,
  RiHistoryLine,
  RiCloseLine,
  RiTimeLine,
  RiInformationLine,
  RiQuestionLine,
  RiErrorWarningLine,
  RiProhibitedLine,
  RiLoader4Line,
  RiMoreLine,
} from '@remixicon/react';

interface Project {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  unresolved_count?: number;
  is_demo?: boolean;
}



interface ProjectState {
  projectId: string;
  period: string;
  project: {
    id: string;
    name: string;
    description: string | null;
    created_at: string;
  };
  stats: {
    facts: number;
    events: number;
    openConflicts: number;
    activeIntegrations: number;
    pendingEvents?: number;
    deadLettered?: number;
  };
  currentState: any[];
  history: any[];
  conflicts: any[];
  recentEvents: any[];
  updatesSinceRead: any[];
  read: { lastReadAt: string | null; lastVisitedAt: string | null };
  sources: {
    id: string;
    source: string;
    status: string;
    last_sync_at: string | null;
    config?: {
      channel_count?: number;
      team_count?: number;
      file_key?: string;
      import_history?: boolean;
    };
  }[];
  whatChanged: any[];
}

type Period = '24h' | '7d' | '30d' | 'all';

// A "visit" for the since-last-visit digest — returns within this gap keep
// the previous baseline, so a refresh doesn't wipe the digest.
const VISIT_SESSION_GAP_MS = 15 * 60 * 1000;

// Cards whose underlying fact changed within this window get an "Updated"
// marker — turns the decisions grid from inventory into a change surface.
const FRESH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const PERIODS: { value: Period; label: string }[] = [
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: 'all', label: 'All' },
];

const SOURCE_COLORS: Record<string, string> = {
  figma: 'bg-blue-50 text-blue-600',
  slack: 'bg-purple-50 text-purple-600',
  gdocs: 'bg-green-50 text-green-600',
};

const FACT_META: Record<string, { bg: string; text: string; subject: string; body: string; muted: string; border: string }> = {
  approved: { bg: 'bg-fill', text: 'text-ink-secondary', subject: 'text-ink/70', body: 'text-ink/60', muted: 'text-ink/45', border: 'border-ink/10' },
  added: { bg: 'bg-blue-100', text: 'text-blue-800', subject: 'text-blue-900/70', body: 'text-blue-900/60', muted: 'text-blue-900/45', border: 'border-blue-900/10' },
  modify: { bg: 'bg-amber-100', text: 'text-amber-800', subject: 'text-amber-900/70', body: 'text-amber-900/60', muted: 'text-amber-900/45', border: 'border-amber-900/10' },
  modified: { bg: 'bg-amber-100', text: 'text-amber-800', subject: 'text-amber-900/70', body: 'text-amber-900/60', muted: 'text-amber-900/45', border: 'border-amber-900/10' },
  removed: { bg: 'bg-red-100', text: 'text-red-800', subject: 'text-red-900/70', body: 'text-red-900/60', muted: 'text-red-900/45', border: 'border-red-900/10' },
};

const DEFAULT_FACT_META = { bg: 'bg-fill', text: 'text-ink-secondary', subject: 'text-ink/70', body: 'text-ink/60', muted: 'text-ink/45', border: 'border-ink/10' };

// t() echoes the key back on a miss, so check before using as a label

// On a conflicted card the arrow line reads "Approved → Removal requested":
// the confirmed state vs what the new event proposes.
const PROPOSED_LABELS: Record<string, string> = {
  remove: 'Removal requested',
  add: 'Addition proposed',
  modify: 'Change proposed',
  approve: 'Approval proposed',
  reject: 'Rejection proposed',
  in_progress: 'Work proposed',
  undecided: 'Undecided proposal',
};

// Unified status system:
//   STATUS  — the state of the decision (approved / in progress / needs
//             decision / disputed / out of scope)
//   EVENT   — what happened (added / removed / scope changed / changed),
//             shown next to the status, never instead of it.
const SETTLED_STATES = new Set(['approved', 'approve', 'confirmed', 'added', 'add', 'modified', 'modify', 'in_progress', 'out_of_scope', 'removed', 'remove', 'reject', 'rejected', 'undecided']);

function settledStatus(s?: string): 'approved' | 'inProgress' | 'outOfScope' | 'needsDecision' {
  if (s === 'approved' || s === 'approve' || s === 'confirmed' || s === 'added' || s === 'add' || s === 'modified' || s === 'modify') return 'approved';
  if (s === 'in_progress') return 'inProgress';
  if (s === 'out_of_scope' || s === 'removed' || s === 'remove' || s === 'reject' || s === 'rejected') return 'outOfScope';
  return 'needsDecision'; // undecided and anything else unsettled
}

// Resolution history writes machine states into reasons ("Accepted: out_of_scope")
// — render stored rows with the same human labels as statuses elsewhere.
function humanizeReason(reason: string): string {
  const m = reason.match(/^(.+?):\s*([a-z_]+)$/);
  if (!m) return reason;
  const labels: Record<string, string> = {
    out_of_scope: 'status.outOfScope', approved: 'status.approved', added: 'status.approved',
    in_progress: 'status.inProgress', needs_decision: 'status.needsDecision', disputed: 'status.disputed',
  };
  return labels[m[2].toLowerCase()] ? `${m[1]}: ${t(labels[m[2].toLowerCase()])}` : reason;
}

// An unresolved conflict overrides the status — the decision is disputed.
function displayStatus(fact: { current_state?: string }, hasConflict: boolean, prevSettled?: string | null) {
  if (hasConflict) return 'disputed' as const;
  const s = fact.current_state?.toLowerCase();
  if (SETTLED_STATES.has(s || '')) return settledStatus(s);
  if (prevSettled === 'approved' || prevSettled === 'inProgress' || prevSettled === 'outOfScope') return prevSettled;
  return 'needsDecision' as const;
}

function displayEvent(fact: { current_state?: string }): 'added' | 'removed' | 'scopeChanged' | 'changed' | null {
  const s = fact.current_state?.toLowerCase();
  if (s === 'added' || s === 'add') return 'added';
  if (s === 'removed' || s === 'remove') return 'removed';
  if (s === 'scope_change') return 'scopeChanged';
  if (s === 'modify' || s === 'modified' || s === 'change') return 'changed';
  return null;
}

type StatusKey = 'approved' | 'inProgress' | 'needsDecision' | 'disputed' | 'outOfScope';

const STATUS_COLORS: Record<StatusKey, { bar: string; pill: string }> = {
  approved:      { bar: 'bg-emerald-400', pill: 'bg-emerald-100 text-emerald-800' },
  inProgress:    { bar: 'bg-blue-400',    pill: 'bg-blue-100 text-blue-800' },
  needsDecision: { bar: 'bg-amber-400',   pill: 'bg-amber-100 text-amber-800' },
  disputed:      { bar: 'bg-rose-400',    pill: 'bg-rose-100 text-rose-800' },
  outOfScope:    { bar: 'bg-line-strong', pill: 'bg-fill text-ink-secondary' },
};

const STATUS_ICONS: Record<StatusKey, ReactNode> = {
  approved:      <RiCheckLine size={13} />,
  inProgress:    <RiTimeLine size={13} />,
  needsDecision: <RiQuestionLine size={13} />,
  disputed:      <RiErrorWarningLine size={13} />,
  outOfScope:    <RiProhibitedLine size={13} />,
};

// Raw external IDs aren't meaningful to show: Figma user "1624093726897831277",
// Slack user/channel "U0C337Z8NGH" (letter + uppercase alnum).
const isRawExternalId = (s: string) => /^[0-9_-]{10,}$/.test(s) || /^[A-Z][A-Z0-9_-]{9,}$/.test(s);

// True when the original message adds nothing over the interpreted title —
// identical text, or the title is fully contained in it (or vice versa).
const isDuplicateText = (a?: string, b?: string) => {
  if (!a || !b) return false;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9а-яё]+/giu, ' ').replace(/\s+/g, ' ').trim();
  const na = norm(a);
  const nb = norm(b);
  return na === nb || na.includes(nb) || nb.includes(na);
};

function SectionHeader({ title, meta, right, caps = true }: { title: string; meta?: ReactNode; right?: ReactNode; caps?: boolean }) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className={caps
          ? 'text-xs font-semibold uppercase tracking-wider text-ink-faint'
          : 'text-[13px] font-semibold text-ink-secondary'
        }>{title}</h2>
        {right}
      </div>
      {meta && <div className="mt-2">{meta}</div>}
    </div>
  );
}

function LoadingNote({ className = '' }: { className?: string }) {
  return (
    <p className={`flex items-center gap-2 text-sm text-ink-faint ${className}`}>
      <RiLoader4Line size={15} className="animate-spin" aria-hidden="true" />
      {t('dashboard.loading')}
    </p>
  );
}

function CardMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent | KeyboardEvent) => {
      const menu = ref.current;
      if (!menu?.open) return;
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !menu.contains(event.target as Node)) {
        menu.open = false;
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);
  return (
    <details ref={ref} className="group relative -my-1 ml-auto">
      <summary aria-label={t('dashboard.moreActions')}
        className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-md text-ink-ghost transition-colors hover:text-ink-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">
        <RiMoreLine size={17} aria-hidden="true" />
      </summary>
      <div
        aria-hidden="true"
        onPointerDown={() => { if (ref.current) ref.current.open = false }}
        className="fixed inset-0 z-40 hidden bg-black/30 group-open:max-sm:block group-open:max-sm:animate-[sheet-fade_.2s_ease-out]"
      />
      <div className="absolute right-0 top-full z-50 mt-1 w-60 rounded-panel bg-white p-2 shadow-float max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:mt-0 max-sm:w-auto max-sm:animate-[sheet-up_.28s_cubic-bezier(.32,.72,0,1)] max-sm:p-3"
        onClick={() => { if (ref.current) ref.current.open = false; }}>
        <div aria-hidden="true" className="mx-auto mb-2 hidden h-1 w-9 rounded-full bg-line max-sm:block" />
        {children}
      </div>
    </details>
  );
}

export function ProjectSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-12" aria-busy="true">
      <div className="order-1 flex min-w-0 flex-col gap-10 lg:col-span-8 lg:col-start-1">
        <header className="-mb-4">
          <div className="h-[30px] w-44 animate-pulse rounded-lg bg-fill" aria-hidden="true" />
        </header>
        <section>
          <div className="mb-8 flex items-center gap-3" aria-hidden="true">
            <div className="h-3 min-w-0 flex-1 rounded-full bg-fill" />
          </div>
          <div className="rounded-card bg-fill-soft">
            <LoadingNote className="justify-center py-16" />
          </div>
        </section>
        <section>
          <div className="mb-4 flex items-baseline gap-5" aria-hidden="true">
            <span className="text-base font-semibold text-ink">{t('dashboard.activity.unread')}</span>
            <span className="text-base font-semibold text-ink-faint">{t('dashboard.activity.all')}</span>
          </div>
          <div className="rounded-card bg-fill-soft">
            <LoadingNote className="justify-center py-8" />
          </div>
        </section>
      </div>

      <div className="order-2 min-w-0 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1">
        <section>
          <SectionHeader title={t('dashboard.needsAttention')} caps={false} />
          <div className="rounded-card bg-fill-soft">
            <LoadingNote className="justify-center py-12" />
          </div>
        </section>
      </div>
    </div>
  );
}

export function ProjectDashboard({ slug }: { slug?: string }) {
  const router = useRouter();

  const [state, setState] = useState<ProjectState | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('7d');
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolvingDecision, setResolvingDecision] = useState<string | null>(null);

  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());
  const [stateFilter, setStateFilter] = useState<StatusKey | null>(null);

  const [activityFilter, setActivityFilter] = useState<'unread' | 'all'>('unread');
  const [showAllFacts, setShowAllFacts] = useState(false);
  const [showAllUpdates, setShowAllUpdates] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedFactId, setSelectedFactId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creatingDemo, setCreatingDemo] = useState(false);
  const [sourcesSkipped, setSourcesSkipped] = useState(false);

  useEffect(() => {
    setSourcesSkipped(Boolean(
      selectedProjectId && localStorage.getItem(`klynt_skip_sources:${selectedProjectId}`),
    ));
  }, [selectedProjectId]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [visitBaseline, setVisitBaseline] = useState<number | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const aboutRef = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    const closeAbout = (event: PointerEvent | KeyboardEvent) => {
      const menu = aboutRef.current;
      if (!menu?.open) return;
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !menu.contains(event.target as Node)) {
        menu.open = false;
      }
    };
    document.addEventListener('pointerdown', closeAbout);
    document.addEventListener('keydown', closeAbout);
    return () => {
      document.removeEventListener('pointerdown', closeAbout);
      document.removeEventListener('keydown', closeAbout);
    };
  }, []);

  const fetchData = useCallback(async (selectedPeriod: Period, projectId: string, optimistic = false) => {
    setLoading(true);
    try {
      const stateRes = await fetch(`/api/project/state?period=${selectedPeriod}&projectId=${projectId}`);
      const stateData = await stateRes.json();

      if (stateData.error) {
        if (!optimistic) setError(stateData.error);
        return false;
      }
      setState(stateData);
      try { sessionStorage.removeItem('klynt_new_project'); } catch {}
      return true;
    } catch (err: any) {
      if (!optimistic) setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const queryProjectId = new URLSearchParams(window.location.search).get('projectId');
    const slugParam = slug;
    let lastId = '';
    try { lastId = localStorage.getItem('klynt:lastProject') || ''; } catch {}
    const optimistic = !slugParam && !queryProjectId && lastId;
    const optimisticFetch = optimistic ? fetchData('7d', lastId, true) : null;
    fetch('/api/projects')
      .then(res => res.json())
      .then(data => {
        if (data.projects && data.projects.length > 0) {
          setProjects(data.projects);
          const bySlug = slugParam ? data.projects.find((p: Project) => p.slug === slugParam || p.id === slugParam) : null;
          const byQuery = queryProjectId ? data.projects.find((p: Project) => p.id === queryProjectId) : null;
          const initial = bySlug || byQuery || data.projects[0];
          setSelectedProjectId(initial.id);
          try { localStorage.setItem('klynt:lastProject', initial.id); } catch {}
          if (!slugParam) {
            const url = initial.slug ? `/project/${initial.slug}` : `/project?projectId=${initial.id}`;
            window.history.replaceState(null, '', url);
          }
          if (initial.id !== lastId || !optimisticFetch) {
            fetchData('7d', initial.id);
          } else {
            optimisticFetch.then(ok => { if (!ok) fetchData('7d', initial.id); });
          }
        } else {
          setProjects([]);
          setLoading(false);
        }
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [fetchData, slug]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && selectedProjectId) {
        fetchData(period, selectedProjectId, true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [fetchData, period, selectedProjectId]);

  // "Since last visit" baseline — kept in localStorage. A visit counts as new
  // only after a real gap, so refreshes within a session keep the baseline.
  useEffect(() => {
    if (!selectedProjectId) return;
    const key = `klynt:visit:${selectedProjectId}`;
    try {
      const prev = Number(localStorage.getItem(key) || 0);
      if (!prev || Date.now() - prev > VISIT_SESSION_GAP_MS) {
        localStorage.setItem(key, String(Date.now()));
      }
      setVisitBaseline(prev || null);
    } catch {}
  }, [selectedProjectId]);

  // The sheet is a real modal: move focus into it, trap Tab, close on
  // Escape and return focus to the card that opened it.
  useEffect(() => {
    if (!selectedFactId) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    // Lock scroll on the root scroller only — setting overflow on body makes
    // body a scroll container and un-sticks the sticky topbar (it scrolls away).
    const prevDocOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const target = drawerRef.current?.querySelector<HTMLElement>('[data-autofocus]') || drawerRef.current;
      target?.focus();
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSelectedFactId(null);
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        )
      ).filter(el => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true');
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.documentElement.style.overflow = prevDocOverflow;
      previousFocus?.focus();
    };
  }, [selectedFactId]);

  const handleCreateDemo = async () => {
    setCreatingDemo(true);
    try {
      const res = await fetch('/api/projects/demo', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.project) {
        signalRouteStart();
        router.push(`/project/${data.project.slug || data.project.id}`);
        return;
      }
      setError(data.error || t('dashboard.sampleFailed'));
      setCreatingDemo(false);
    } catch {
      setError(t('dashboard.sampleFailed'));
      setCreatingDemo(false);
    }
  };

  const handleProjectChange = (projectId: string) => {
    setSelectedProjectId(projectId);
    try { localStorage.setItem('klynt:lastProject', projectId); } catch {}
    setStateFilter(null);
    setShowAllFacts(false);
    setShowAllUpdates(false);
    const target = projects.find(p => p.id === projectId);
    window.history.replaceState(null, '', target?.slug ? `/project/${target.slug}` : `/project?projectId=${projectId}`);
    fetchData(period, projectId);
  };

  const toggleEventDetails = (eventId: string) => {
    setExpandedEvents(prev => {
      const next = new Set(prev);
      if (next.has(eventId)) next.delete(eventId);
      else next.add(eventId);
      return next;
    });
  };

  const resolveConflict = async (conflictId: string, decision: 'keep_current' | 'accept_new' | 'clarify' | 'reopen', newState?: string) => {
    setResolving(conflictId);
    setResolvingDecision(decision);
    try {
      const res = await fetch(`/api/conflicts/${conflictId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, newState }),
      });
      if (res.ok) {
        const { conflict } = await res.json();
        setState(prev => prev ? { ...prev, conflicts: prev.conflicts.map(c => c.id === conflictId ? conflict : c) } : null);
        if (selectedProjectId) fetchData(period, selectedProjectId);
      } else {
        const data = await res.json();
        setActionError(data.error || t('dashboard.resolveFailed'));
      }
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setResolving(null);
      setResolvingDecision(null);
    }
  };

  const confirmCandidate = async (eventId: string) => {
    setResolving(eventId);
    try {
      const res = await fetch(`/api/candidates/${eventId}/confirm`, { method: 'POST' });
      if (res.ok) {
        if (selectedProjectId) fetchData(period, selectedProjectId);
      } else {
        const data = await res.json();
        setActionError(data.error || t('dashboard.resolveFailed'));
      }
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setResolving(null);
    }
  };

  const rejectCandidate = async (eventId: string) => {
    setResolving(eventId);
    try {
      const res = await fetch(`/api/candidates/${eventId}/reject`, { method: 'POST' });
      if (res.ok) {
        if (selectedProjectId) fetchData(period, selectedProjectId);
      } else {
        const data = await res.json();
        setActionError(data.error || t('dashboard.resolveFailed'));
      }
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setResolving(null);
    }
  };

  const unresolveConflict = async (conflictId: string) => {
    setResolving(conflictId);
    try {
      const res = await fetch(`/api/conflicts/${conflictId}/unresolve`, { method: 'POST' });
      if (res.ok) {
        const { conflict } = await res.json();
        setState(prev => prev ? { ...prev, conflicts: prev.conflicts.map(c => c.id === conflictId ? conflict : c) } : null);
        if (selectedProjectId) fetchData(period, selectedProjectId);
      } else {
        const data = await res.json();
        setActionError(data.error || t('dashboard.undoFailed'));
      }
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setResolving(null);
    }
  };

  const markUpdatesRead = async () => {
    if (!selectedProjectId || !latestUpdateAt) return;
    setResolving('mark-read');
    setActionError(null);
    try {
      const res = await fetch('/api/project/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: selectedProjectId, through: latestUpdateAt }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('dashboard.resolveFailed'));
      setState(prev => prev ? {
        ...prev,
        updatesSinceRead: [],
        read: { ...prev.read, lastReadAt: data.lastReadAt },
      } : prev);
    } catch (err: any) {
      setActionError(err.message || t('dashboard.resolveFailed'));
    } finally {
      setResolving(null);
    }
  };

  const handlePeriodChange = (p: Period) => {
    setPeriod(p);
    setExpanded(false);
    if (selectedProjectId) {
      fetchData(p, selectedProjectId);
    }
  };

  if (loading && !state) {
    // During onboarding (no project yet, or one just created) a dashboard
    // skeleton promises structure that doesn't exist — a quiet spinner fits.
    const justCreated = typeof window !== 'undefined' && !!sessionStorage.getItem('klynt_new_project');
    const onboarding = projects.length === 0 || justCreated;
    return (
      <div className="flex min-h-screen flex-col bg-app-bg">
        <TopNavigation projects={projects} selectedProjectId={selectedProjectId} activeItem="project" loading />
        {onboarding ? (
          <main className="flex flex-1 items-center justify-center px-4">
            <style>{`
              @keyframes planePop { 0%{transform:scale(0);opacity:0} 25%{transform:scale(1);opacity:1} 78%{opacity:1} 100%{transform:scale(1);opacity:0} }
              .plane-pop { transform-box: fill-box; transform-origin: center; animation: planePop 2.6s ease-in-out infinite; }
            `}</style>
            <div className="flex flex-col items-center gap-4 text-sm text-ink-muted">
              <svg viewBox="0 0 96 44" width="72" aria-hidden="true">
                <rect x="10" y="10" width="24" height="24" fill="#A9C8DA" className="plane-pop" />
                <rect x="38" y="10" width="24" height="24" fill="#F0EAEC" className="plane-pop" style={{ animationDelay: '.3s' }} />
                <rect x="66" y="10" width="24" height="24" fill="#3B1523" className="plane-pop" style={{ animationDelay: '.6s' }} />
              </svg>
              <span role="status">
                {justCreated ? t('dashboard.settingUpProject') : t('dashboard.loadingWorkspace')}
              </span>
            </div>
          </main>
        ) : (
          <main className="mx-auto w-full max-w-[1400px] flex-1 px-3 py-4 sm:px-8 sm:py-6">
            <ProjectSkeleton />
          </main>
        )}
      </div>
    );
  }
  if (error) return <div className="p-8 text-center text-red-500">Error: {error}</div>;
  if (projects.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-app-bg">
        <TopNavigation projects={[]} selectedProjectId={null} activeItem="project" />
        <main className="flex flex-1 flex-col items-center justify-center px-4 pb-24">
          <div className="w-full max-w-lg text-center">
            <svg viewBox="0 0 160 88" width="150" aria-hidden="true" className="mx-auto mb-7 block">
              <rect x="0" y="0" width="60" height="26" fill="#F0EAEC" />
              <rect x="44" y="18" width="72" height="26" fill="#A9C8DA" />
              <rect x="96" y="8" width="20" height="20" fill="#E09FB4" />
              <rect x="30" y="48" width="86" height="30" fill="#3B1523" />
              <rect x="124" y="60" width="36" height="18" fill="#A9C8DA" />
            </svg>
            <h1 className="text-2xl font-semibold text-ink">{t('dashboard.createFirst')}</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              {t('dashboard.emptyProjectText')}
            </p>
            <div className="mt-7 flex flex-col items-center gap-3">
              <button
                onClick={() => setCreateOpen(true)}
                className="rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)]"
              >
                {t('sidebar.newProject')}
              </button>
              <button
                onClick={handleCreateDemo}
                disabled={creatingDemo}
                className="text-sm text-ink-muted transition hover:text-ink hover:underline disabled:opacity-50"
              >
                {creatingDemo ? t('dashboard.preparingSample') : t('dashboard.seeExample')}
              </button>
            </div>
          </div>
        </main>
        <NewProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
      </div>
    );
  }
  if (!state) return null;

  // Onboarding step 2 — project exists but nothing is connected yet.
  // Render a focused screen instead of the empty dashboard chrome.
  if (!loading && state.stats.activeIntegrations === 0 && state.currentState.length === 0 && !sourcesSkipped) {
    return (
      <div className="flex min-h-screen flex-col bg-app-bg">
        <TopNavigation projects={projects} selectedProjectId={selectedProjectId} activeItem="project" />
        <main className="flex flex-1 flex-col items-center justify-center px-4 pb-24">
          <div className="w-full max-w-lg">
            <div className="text-center">
              <p className="text-[13px] font-medium text-ink-faint">{state.project.name}</p>
              <h1 className="mt-2 text-2xl font-semibold text-ink">{t('dashboard.connectSourcesTitle')}</h1>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{t('dashboard.connectSourcesHint')}</p>
            </div>
            <div className="mt-7 divide-y divide-line-soft rounded-card border border-line bg-white px-5 py-1.5">
              {(['figma', 'slack', 'linear', 'telegram'] as const)
                .filter((source) => getEnabledConnectors().includes(source))
                .map((source) => (
                  <div key={source} className="flex items-center gap-3 py-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fill-soft">
                      {source === 'figma' ? <FigmaIcon size={18} /> : source === 'slack' ? <SlackIcon size={18} /> : source === 'linear' ? <LinearIcon size={18} /> : <TelegramIcon size={18} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">
                        {{ figma: 'Figma', slack: 'Slack', linear: 'Linear', telegram: 'Telegram' }[source]}
                      </p>
                      <p className="truncate text-xs text-ink-muted">{t(`integrations.${source}.desc`)}</p>
                    </div>
                    <a
                      href={source === 'telegram'
                        ? `/integrations?projectId=${selectedProjectId}`
                        : `/api/integrations/${source}/connect?project_id=${selectedProjectId}`}
                      className="shrink-0 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)]"
                    >
                      {t('integrations.connect')}
                    </a>
                  </div>
                ))}
            </div>
            <div className="mt-5 text-center">
              <button
                onClick={() => {
                  if (selectedProjectId) localStorage.setItem(`klynt_skip_sources:${selectedProjectId}`, '1');
                  setSourcesSkipped(true);
                }}
                className="text-[13px] text-ink-muted transition hover:text-ink hover:underline"
              >
                {t('dashboard.skipSources')}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateFull = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatRelative = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return t('dashboard.justNow');
    if (m < 60) return `${m} ${tp(m, 'plural.minAgo')}`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} ${tp(h, 'plural.hAgo')}`;
    const d = Math.floor(h / 24);
    return `${d} ${tp(d, 'plural.dAgo')}`;
  };

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const unresolvedCount = state.conflicts.filter((c: any) => c.status !== 'resolved').length;

  const lastUpdated = state.currentState
    .filter((f: any) => f.last_updated_at)
    .sort((a: any, b: any) => new Date(b.last_updated_at).getTime() - new Date(a.last_updated_at).getTime())[0]?.last_updated_at;

  // Match conflicts to facts by the explicit fact link first; subjects are
  // LLM-generated and drift in casing/spelling between events.
  const normSubject = (s: string) => (s || '').toLowerCase().trim();
  const openConflicts = state.conflicts.filter((c: any) => c.status !== 'resolved');
  const conflictForFact = (f: any) => openConflicts.find((c: any) =>
    c.previous_fact_id === f.id || normSubject(c.subject) === normSubject(f.subject));
  const factStatus = new Map<string, StatusKey>();
  const prevSettledFor = (fact: any) => {
    const h = state.history
      .filter((x: any) => x.fact_id === fact.id && x.previous_state && SETTLED_STATES.has(x.previous_state?.toLowerCase()))
      .sort((a: any, b: any) => new Date(b.decided_at || b.created_at).getTime() - new Date(a.decided_at || a.created_at).getTime())[0];
    return h ? settledStatus(h.previous_state?.toLowerCase()) : null;
  };
  for (const f of state.currentState) {
    factStatus.set(f.id, displayStatus(f, !!conflictForFact(f), prevSettledFor(f)));
  }
  const stateCounts: Record<StatusKey, number> = { approved: 0, inProgress: 0, needsDecision: 0, disputed: 0, outOfScope: 0 };
  for (const f of state.currentState) stateCounts[factStatus.get(f.id)!]++;

  const newSinceVisit = state.updatesSinceRead || [];

  // Since-last-visit digest: what arrived since the previous session. Counts
  // are vs the local visit baseline; updates additionally must still be unread.
  const sinceDigest = visitBaseline ? {
    updates: newSinceVisit.filter((e: any) =>
      new Date(e.source_timestamp || e.created_at || 0).getTime() > visitBaseline).length,
    questions: openConflicts.filter((c: any) =>
      new Date(c.created_at || c.proposedEvent?.raw?.timestamp || 0).getTime() > visitBaseline).length,
    decisions: state.currentState.filter((f: any) =>
      f.last_updated_at && new Date(f.last_updated_at).getTime() > visitBaseline).length,
  } : null;
  const changesSinceVisit = newSinceVisit.length;
  const latestUpdateAt = newSinceVisit[0]?.source_timestamp || newSinceVisit[0]?.created_at || null;
  const activeSources = (state.sources || []).filter((source: any) => source.status === 'active');
  const latestSourceCheck = activeSources
    .map((source: any) => source.last_sync_at)
    .filter(Boolean)
    .sort((a: string, b: string) => new Date(b).getTime() - new Date(a).getTime())[0];

  const getPreviousState = (factId: string) => {
    const factHistory = state.history
      .filter((h: any) => h.fact_id === factId && h.previous_state)
      .sort((a: any, b: any) => new Date(b.decided_at || b.created_at).getTime() - new Date(a.decided_at || a.created_at).getTime());
    return factHistory[0]?.previous_state || null;
  };

  const capitalize = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

  // Group whatChanged by source date
  const groupedEvents = state.whatChanged.reduce((acc: Record<string, any[]>, event: any) => {
    const date = formatDateFull(event.source_timestamp || event.created_at);
    if (!acc[date]) acc[date] = [];
    acc[date].push(event);
    return acc;
  }, {});

  const sortedDates = Object.keys(groupedEvents).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  const displayDates = expanded ? sortedDates : sortedDates.slice(0, 2);
  const hiddenCount = state.whatChanged.length - displayDates.reduce((sum, d) => sum + groupedEvents[d].length, 0);
  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const isSampleProject = Boolean(selectedProject?.is_demo);

  const selectedFact = selectedFactId ? state.currentState.find((f: any) => f.id === selectedFactId) : null;
  const selectedHistory = selectedFact
    ? state.history
        .filter((h: any) => h.fact_id === selectedFact.id && h.new_state && h.previous_state?.toLowerCase() !== h.new_state?.toLowerCase() && h.reason !== 'test')
        .sort((a: any, b: any) => new Date(b.decided_at || b.created_at).getTime() - new Date(a.decided_at || a.created_at).getTime())
    : [];
  const selectedMeta = selectedFact ? (FACT_META[selectedFact.current_state?.toLowerCase()] || DEFAULT_FACT_META) : null;
  const selectedStatus = selectedFact ? (factStatus.get(selectedFact.id) || 'needsDecision') : 'needsDecision';

  const groupedWhy = selectedFact
    ? [...selectedHistory].reverse().reduce((acc: any[], h: any) => {
        const last = acc[acc.length - 1];
        if (last && last.reason === h.reason && last.source === h.source && last.author === h.author && last.decision_source === h.decision_source && last.decided_by_label === h.decided_by_label) {
          last.occurrences.push(h);
          return acc;
        }
        acc.push({ ...h, occurrences: [h] });
        return acc;
      }, [])
    : [];

  const activityToggle = (
    <div role="group" aria-label={t('dashboard.activityFilter')} className="flex items-baseline gap-5">
      {(['unread', 'all'] as const).map(filter => (
        <button type="button" key={filter} aria-pressed={activityFilter === filter}
          onClick={() => setActivityFilter(filter)}
          className={`text-base font-semibold transition-colors ${activityFilter === filter ? 'text-ink' : 'text-ink-faint hover:text-ink-secondary'}`}>
          {t(`dashboard.activity.${filter}`)}
          {filter === 'unread' && changesSinceVisit > 0 && (
            <span className="ml-1.5 font-normal text-ink-faint">{changesSinceVisit}</span>
          )}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-app-bg">
      <TopNavigation
        projects={projects}
        selectedProjectId={selectedProjectId}
        activeItem="project"
        onProjectChange={handleProjectChange}
        loading={loading}
      />

      {loading && (
        <div className="pointer-events-none fixed left-0 right-0 top-0 z-[60]">
          <div className="h-0.5 w-full overflow-hidden bg-ink/[0.06]">
            <div
              className="h-full w-2/5 rounded-full bg-ink/80"
              style={{
                animation: 'klynt-progress 1.1s ease-in-out infinite',
              }}
            />
          </div>
          <style jsx>{`
            @keyframes klynt-progress {
              0% { transform: translateX(-100%); }
              50% { transform: translateX(250%); }
              100% { transform: translateX(250%); }
            }
          `}</style>
        </div>
      )}

      <main className="relative mx-auto w-full max-w-[1400px] flex-1 px-3 py-6 sm:px-8 sm:py-8">
        <div className={`flex flex-col gap-y-10 transition-opacity lg:block lg:flow-root ${loading ? 'opacity-50' : ''}`}>
          {/* Right column — desktop: floats right, independent of the left
              column's height; mobile: between decisions and Activity via order. */}
          <div className="order-2 min-w-0 lg:float-right lg:w-[calc(33.3333%-1.5rem)]">
            <section>
              <SectionHeader
                title={unresolvedCount > 0
                  ? t('dashboard.needsAttentionCount', { count: unresolvedCount })
                  : t('dashboard.needsAttention')}
                caps={false}
              />
              {(state.stats.deadLettered || 0) > 0 && (
                <p className="mb-3 text-xs text-ink-faint">
                  {t('dashboard.failedEvents', { count: state.stats.deadLettered || 0 })}
                </p>
              )}
              {unresolvedCount === 0 ? (
                (state.stats.activeIntegrations || 0) === 0 ? (
                  <div className="rounded-card bg-fill-soft p-5">
                    <p className="text-sm text-ink-muted">{t('dashboard.noQuestionsYet')}</p>
                    <p className="mt-1 text-[13px] leading-snug text-ink-faint">{t('dashboard.noQuestionsYetHint')}</p>
                  </div>
                ) : (
                <div className="flex items-start gap-3.5 rounded-card bg-fill-soft p-5">
                  <svg viewBox="0 0 72 56" width="44" aria-hidden="true" className="shrink-0">
                    <rect x="6" y="8" width="36" height="22" fill="#F0EAEC" />
                    <rect x="14" y="14" width="36" height="22" fill="#A9C8DA" />
                    <rect x="22" y="20" width="36" height="22" fill="#3B1523" />
                    <circle cx="48" cy="37" r="13" fill="#fff" style={{ filter: 'drop-shadow(0 1px 3px rgba(21,26,35,0.16))' }} />
                    <path d="M42 37.5 46 41.5 54 32.5" stroke="#151A23" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-ink">{t('dashboard.allCaughtUp')}</p>
                    <p className="mt-0.5 text-[13px] leading-snug text-ink-faint">{t('dashboard.allCaughtUpHint')}</p>
                  </div>
                </div>
                )
              ) : (
                <div className="space-y-4">
                  {state.conflicts.filter((c: any) => c.status !== 'resolved').map((conflict: any) => {
                    const relatedFact = state.currentState.find((f: any) =>
                      f.id === conflict.previous_fact_id || normSubject(f.subject) === normSubject(conflict.subject));
                    const actions = conflictActions(conflict.currentState, conflict.proposedEvent?.action, conflict.conflict_type);
                    const cardSource = conflict.proposedEvent?.raw?.source;
                    const cardAuthor = conflict.proposedEvent?.raw?.metadata?.author?.name || conflict.proposedEvent?.raw?.author_id;
                    const cardTime = conflict.proposedEvent?.raw?.timestamp || conflict.proposedEvent?.created_at;
                    const showAuthor = cardAuthor && !isRawExternalId(cardAuthor);
                    return (
                      <div
                        key={conflict.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => relatedFact && setSelectedFactId(relatedFact.id)}
                        onKeyDown={(e) => { if (relatedFact && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSelectedFactId(relatedFact.id); } }}
                        className="cursor-pointer rounded-card border border-line bg-white p-5 pb-4 transition hover:border-line-strong"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[15px] font-semibold leading-snug text-ink">{capitalize(conflict.subject)}</p>
                          <span onClick={(e) => e.stopPropagation()}>
                            <CardMenu>
                              {relatedFact && (
                                <button onClick={() => setSelectedFactId(relatedFact.id)}
                                  className="flex min-h-9 w-full items-center rounded-lg px-3 py-2 text-left text-sm text-ink-secondary transition-colors hover:bg-fill">
                                  {t('decisionAction.viewEvidence')}
                                </button>
                              )}
                              {conflict.resolution !== 'needs_clarification' && (
                                <>
                                  <button onClick={() => resolveConflict(conflict.id, 'clarify')}
                                    disabled={resolving === conflict.id}
                                    className="flex min-h-9 w-full items-center rounded-lg px-3 py-2 text-left text-sm text-ink-secondary transition-colors hover:bg-fill disabled:opacity-50">
                                    {t('dashboard.notSure')}
                                  </button>
                                  <p className="px-3 pb-1.5 pt-1 text-xs leading-relaxed text-ink-faint">
                                    {t('decisionAction.clarificationHelp')}
                                  </p>
                                </>
                              )}
                            </CardMenu>
                          </span>
                        </div>
                        <p className="mt-2 text-[13px] leading-[1.6] text-ink-secondary">
                          {conflict.description}
                        </p>
                        {(cardSource || showAuthor || cardTime) && (
                          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-faint">
                            {cardSource === 'figma' ? <FigmaIcon size={14} /> : cardSource === 'slack' ? <SlackIcon size={14} /> : cardSource === 'linear' ? <LinearIcon size={14} /> : cardSource === 'telegram' ? <TelegramIcon size={14} /> : cardSource ? <RiFileTextLine size={12} className="text-green-500" /> : null}
                            {showAuthor && <span className="text-ink-muted">{cardAuthor}</span>}
                            {showAuthor && cardTime && <span aria-hidden="true" className="-mx-0.5">·</span>}
                            {cardTime && formatRelative(cardTime)}
                          </p>
                        )}
                        {conflict.resolution === 'needs_clarification' ? (
                          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1" onClick={(e) => e.stopPropagation()}>
                            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-amber-700">
                              <RiTimeLine size={13} aria-hidden="true" />{t('decisionAction.awaitingClarification')}
                            </span>
                            <button
                              onClick={() => resolveConflict(conflict.id, 'reopen')}
                              disabled={resolving === conflict.id}
                              className="inline-flex min-h-8 items-center gap-1.5 text-[13px] text-ink-muted underline-offset-4 transition-colors enabled:hover:text-ink enabled:hover:underline disabled:opacity-50"
                            >
                              {resolving === conflict.id && resolvingDecision === 'reopen' && (
                                <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />
                              )}
                              {t('dashboard.undo')}
                            </button>
                          </div>
                        ) : (
                          <>
                          {(actions.acceptKey || (actions.keepKey && relatedFact)) && (
                          <div className="mt-4 flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            {actions.acceptKey && (
                              <button
                                onClick={() => resolveConflict(conflict.id, 'accept_new', conflict.proposedEvent.action)}
                                disabled={resolving === conflict.id}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-[13px] font-medium text-ink-secondary transition-colors enabled:hover:border-line-strong enabled:hover:text-ink disabled:opacity-50 sm:min-h-8"
                              >
                                {resolving === conflict.id && resolvingDecision === 'accept_new' && (
                                  <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />
                                )}
                                {t(actions.acceptKey, { subject: conflict.subject })}
                              </button>
                            )}
                            {actions.keepKey && relatedFact && <button
                              onClick={() => resolveConflict(conflict.id, 'keep_current')}
                              disabled={resolving === conflict.id}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-[13px] font-medium text-ink-secondary transition-colors enabled:hover:border-line-strong enabled:hover:text-ink disabled:opacity-50 sm:min-h-8"
                            >
                              {resolving === conflict.id && resolvingDecision === 'keep_current' && (
                                <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />
                              )}
                              {t(actions.keepKey, { subject: conflict.subject })}
                            </button>}
                          </div>
                          )}
                          {resolving === conflict.id && resolvingDecision === 'clarify' && (
                            <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-ink-muted">
                              <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />{t('dashboard.updating')}
                            </p>
                          )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
                  {state.conflicts.some((c: any) => c.status === 'resolved') && (
                    <details className="group space-y-0.5 pt-1">
                      <summary className="flex cursor-pointer list-none items-center gap-1.5 py-2 text-xs text-ink-muted transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
                        <RiArrowRightSLine size={14} aria-hidden="true" className="shrink-0 text-ink-faint transition-transform duration-150 group-open:rotate-90" />
                        {t('dashboard.resolvedQuestions')}
                        <span className="text-ink-ghost">{state.conflicts.filter((c: any) => c.status === 'resolved').length}</span>
                      </summary>
                      {state.conflicts.filter((c: any) => c.status === 'resolved').map((conflict: any) => {
                        // The route settles the outcome on the linked fact — show it
                        // instead of the raw "Accepted: x" string stored in resolution.
                        const rFact = state.currentState.find((f: any) =>
                          f.id === conflict.previous_fact_id || normSubject(f.subject) === normSubject(conflict.subject));
                        const outcome = rFact ? t(`status.${displayStatus(rFact, false, prevSettledFor(rFact))}`) : null;
                        const customNote = conflict.resolution && !/^(Accepted|Kept current state|Resolved manually)/.test(conflict.resolution)
                          ? conflict.resolution : null;
                        const detail = outcome || customNote;
                        return (
                        <div key={conflict.id} className="flex items-center gap-2 rounded-lg py-1.5 sm:px-2">
                          <RiCheckLine size={14} className="flex-shrink-0 text-emerald-600" />
                          <span className="flex min-w-0 flex-1 items-baseline gap-1.5 text-xs">
                            <span className="truncate text-ink-muted">{capitalize(conflict.subject)}</span>
                            {detail && (
                              <>
                                <span className="-mx-0.5 shrink-0 text-ink-ghost">·</span>
                                <span className="min-w-0 truncate text-ink-faint">{detail}</span>
                              </>
                            )}
                          </span>
                          <button
                            onClick={() => unresolveConflict(conflict.id)}
                            disabled={resolving === conflict.id}
                            className="flex-shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium text-ink-faint transition-colors hover:bg-fill hover:text-ink-secondary disabled:opacity-50"
                          >
                            {resolving === conflict.id ? t('dashboard.updating') : t('dashboard.undo')}
                          </button>
                        </div>
                        );
                      })}
                    </details>
                  )}
            </section>
          </div>


          {/* Left column: header + active sections stack vertically, independent
              of the aside's height (no row spanning → no forced row heights). */}
          <div className="order-1 flex min-w-0 flex-col gap-10 lg:w-[calc(66.6667%-1.5rem)]">
          <header className="-mb-4">
          <div className="flex min-w-0 items-center gap-1.5">
            <h1 className="min-w-0 text-[30px] font-bold tracking-tight text-ink">
              {selectedProject?.name || 'Project'}
            </h1>
            {(isSampleProject || selectedProject?.description || lastUpdated || latestSourceCheck) && (
            <details ref={aboutRef} className="group relative mt-1 shrink-0">
              <summary aria-label={t('dashboard.projectDetails')} title={t('dashboard.projectDetails')}
                className="flex h-7 w-7 cursor-pointer list-none items-center justify-center rounded-full text-ink-ghost transition-colors hover:text-ink-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">
                <RiInformationLine size={18} />
              </summary>
              <div
                aria-hidden="true"
                onPointerDown={() => { if (aboutRef.current) aboutRef.current.open = false }}
                className="fixed inset-0 z-40 hidden bg-black/30 group-open:max-sm:block group-open:max-sm:animate-[sheet-fade_.2s_ease-out]"
              />
              <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-panel bg-white p-4 shadow-float max-sm:fixed max-sm:inset-x-4 max-sm:bottom-4 max-sm:top-auto max-sm:mt-0 max-sm:w-auto max-sm:animate-[sheet-up_.28s_cubic-bezier(.32,.72,0,1)] sm:w-80">
                <div aria-hidden="true" className="mx-auto mb-3 hidden h-1 w-9 rounded-full bg-line max-sm:block" />
                {selectedProject?.description && (
                  <p className="text-sm leading-relaxed text-ink-secondary">{selectedProject.description}</p>
                )}
                {(lastUpdated || latestSourceCheck || (state.stats.pendingEvents || 0) > 0) && (
                  <p className={`text-xs leading-relaxed text-ink-faint ${selectedProject?.description ? 'mt-2.5' : ''}`}>
                    {lastUpdated && <>{t('dashboard.updated')} {formatRelative(lastUpdated)}</>}
                    {latestSourceCheck && (
                      <>{lastUpdated ? ' · ' : ''}{t('dashboard.sourcesChecked')} {formatRelative(latestSourceCheck)}</>
                    )}
                    {(state.stats.pendingEvents || 0) > 0 && (
                      <>{(lastUpdated || latestSourceCheck) ? ' · ' : ''}{t('dashboard.processingEvents', { count: state.stats.pendingEvents || 0 })}</>
                    )}
                  </p>
                )}
                {isSampleProject && (
                  <p className={`rounded-lg bg-amber-100 px-3 py-2 text-xs leading-relaxed text-amber-800 ${selectedProject?.description || lastUpdated || latestSourceCheck || (state.stats.pendingEvents || 0) > 0 ? 'mt-3' : ''}`}>
                    {t('dashboard.sampleNotice')}
                  </p>
                )}
              </div>
            </details>
            )}
          </div>
          {sinceDigest && (sinceDigest.updates + sinceDigest.questions + sinceDigest.decisions) > 0 && (
            <p className="mt-2 text-[13px] leading-snug text-ink-muted">
              {t('dashboard.sinceVisit', { when: formatDateFull(new Date(visitBaseline as number).toISOString()) })}
              {' — '}
              {[
                sinceDigest.updates > 0 && `${sinceDigest.updates} ${tp(sinceDigest.updates, 'plural.newUpdate')}`,
                sinceDigest.questions > 0 && `${sinceDigest.questions} ${tp(sinceDigest.questions, 'plural.newQuestion')}`,
                sinceDigest.decisions > 0 && `${sinceDigest.decisions} ${tp(sinceDigest.decisions, 'plural.decisionChanged')}`,
              ].filter(Boolean).join(' · ')}
            </p>
          )}
          {(state.stats.pendingEvents || 0) > 0 && (
            <p role="status" className="mt-3 text-xs text-ink-muted">
              {t('dashboard.processingEvents', { count: state.stats.pendingEvents || 0 })}
            </p>
          )}
          {actionError && <p role="alert" className="mt-3 text-sm text-red-700">{actionError}</p>}
          </header>

            {/* Current state — aggregate meta lives in the project header */}
            <section>
              {state.currentState.length > 0 && (
                <div className={`mb-8 flex items-center gap-3`}>
                  <div role="group" aria-label={t('dashboard.filterByState')}
                    className="flex h-3 min-w-0 flex-1 overflow-visible rounded-full bg-fill">
                    {(['approved', 'inProgress', 'needsDecision', 'disputed', 'outOfScope'] as const).map(k =>
                      stateCounts[k] > 0 && (
                        <button key={k} type="button"
                          aria-pressed={stateFilter === k}
                          onClick={() => { setStateFilter(stateFilter === k ? null : k); setShowAllFacts(false); }}
                          className={`${STATUS_COLORS[k].bar} group relative transition-opacity first:rounded-l-full last:rounded-r-full before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] ${stateFilter && stateFilter !== k ? 'opacity-20 hover:opacity-100' : 'opacity-90 hover:opacity-100'}`}
                          style={{ flexGrow: stateCounts[k] }}
                        >
                          <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
                            {t(`status.${k}`)}<span className="ml-2 text-white/60">{stateCounts[k]}</span>
                          </span>
                        </button>
                      ),
                    )}
                  </div>
                  <button type="button" aria-pressed={!stateFilter}
                    onClick={() => { setStateFilter(null); setShowAllFacts(false); }}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs transition-colors ${!stateFilter ? 'bg-fill font-medium text-ink' : 'text-ink-faint hover:text-ink'}`}>
                    {stateFilter ? t('dashboard.reset') : (
                      <>{t('dashboard.allAreas')}<span className="ml-1.5 text-ink-faint">{state.currentState.length}</span></>
                    )}
                  </button>
                </div>
              )}
              {state.currentState.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-card bg-fill-soft px-6 py-12 text-center">
                  <span className="flex items-center gap-3">
                    <FigmaIcon size={16} />
                    <SlackIcon size={16} />
                    <TelegramIcon size={16} />
                    <LinearIcon size={16} />
                  </span>
                  <p className="mt-4 text-sm text-ink-muted">{t('dashboard.connectToSeeState')}</p>
                  <a
                    href={selectedProjectId ? `/integrations?projectId=${selectedProjectId}` : '/integrations'}
                    className="mt-5 inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-fg)] transition duration-200 hover:bg-[var(--accent-hover)]"
                  >
                    {t('nav.connectSources')}
                  </a>
                </div>
              ) : (
                (() => {
                  const sortedFacts = (stateFilter ? state.currentState.filter(f => factStatus.get(f.id) === stateFilter) : state.currentState).slice().sort((a: any, b: any) => {
                    // Agreements lead here; open questions already have their
                    // own column and remain available through the filter.
                    const priority: Record<string, number> = { approved: 0, inProgress: 1, needsDecision: 2, disputed: 3, outOfScope: 4 };
                    const pa = priority[factStatus.get(a.id) || 'needsDecision'] ?? 5;
                    const pb = priority[factStatus.get(b.id) || 'needsDecision'] ?? 5;
                    if (pa !== pb) return pa - pb;
                    return (a.subject || '').toLowerCase().localeCompare((b.subject || '').toLowerCase());
                  });
                  const renderFactCard = (fact: any) => {
                    const status = factStatus.get(fact.id) || 'needsDecision';
                    const event = displayEvent(fact);
                    const isFresh = fact.last_updated_at
                      && Date.now() - new Date(fact.last_updated_at).getTime() < FRESH_WINDOW_MS;
                    const relatedConflict = conflictForFact(fact);
                    const pill = relatedConflict ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-800">
                        <RiErrorWarningLine size={13} />
                        {t('status.disputed')}
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[status].pill}`}>
                        {STATUS_ICONS[status]}
                        {t(`status.${status}`)}
                      </span>
                    );
                    return (
                      <button
                        type="button"
                        key={fact.id}
                        onClick={() => setSelectedFactId(fact.id)}
                        className="group relative flex w-[80vw] max-w-[320px] shrink-0 snap-start flex-col rounded-card border border-line bg-white p-4 text-left transition hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600 sm:w-auto sm:max-w-none sm:snap-align-none sm:p-5"
                      >
                        {isFresh && (
                          <span className="absolute right-4 top-5 hidden text-[11px] leading-none text-ink-ghost sm:block">
                            {t('dashboard.updatedShort')} {formatRelative(fact.last_updated_at)}
                          </span>
                        )}
                        <div className="flex items-center justify-between gap-3">
                          <p className={`min-w-0 text-[15px] font-semibold leading-snug text-ink ${isFresh ? 'sm:pr-24' : ''}`}>{capitalize(fact.subject)}</p>
                          <span className="shrink-0 sm:hidden">{pill}</span>
                        </div>
                        {relatedConflict ? (
                          <span className="mt-2 hidden w-fit sm:inline-flex">{pill}</span>
                        ) : (
                          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="hidden sm:inline-flex">{pill}</span>
                            {fact.current_value?.scope && (
                              <span className="text-xs text-ink-faint">{fact.current_value.scope}</span>
                            )}
                            {event && (
                              <span className="text-[11px] text-ink-ghost">{t(`event.${event}`)}</span>
                            )}
                            {isFresh && (
                              <span className="text-[11px] text-ink-ghost sm:hidden">
                                {t('dashboard.updatedShort')} {formatRelative(fact.last_updated_at)}
                              </span>
                            )}
                          </p>
                        )}
                        {(fact.current_value?.decision_summary || fact.evidence_summary) && (
                          <p className="mt-2.5 line-clamp-2 text-xs leading-[1.5] text-ink-muted">
                            {fact.current_value?.decision_summary || fact.evidence_summary}
                          </p>
                        )}
                      </button>
                    );
                  };
                  return (
                    <>
                      <div className={`-mx-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:scroll-px-0 sm:px-0 sm:pb-0 sm:[scrollbar-width:auto] xl:grid-cols-3 [&::-webkit-scrollbar]:hidden ${showAllFacts ? '' : 'sm:[&>*:nth-child(n+7)]:hidden'}`}>
                        {sortedFacts.map(fact => renderFactCard(fact))}
                      </div>
                      {sortedFacts.length > 6 && (
                        <button type="button" onClick={() => setShowAllFacts(v => !v)} aria-expanded={showAllFacts}
                          className="mt-4 hidden min-h-11 text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline sm:block">
                          {showAllFacts ? t('dashboard.showLess') : t('dashboard.showAllDecisions', {
                            count: sortedFacts.length,
                          })}
                        </button>
                      )}
                    </>
                  );
                })()
              )}
            </section>

          </div>
          {/* Activity — bottom of the flow: after the attention column on
              mobile, under the decisions column on desktop. */}
          <div className="order-3 min-w-0 lg:mt-10 lg:w-[calc(66.6667%-1.5rem)]">
          {/* Unread events live in Activity, independent of its period filter. */}
          {state.stats.activeIntegrations === 0 ? (
          <section>
            <h2 className="text-base font-semibold text-ink">{t('dashboard.activity.unread')}</h2>
            <p className="mt-4 text-sm text-ink-faint">{t('dashboard.connectToSeeChanges')}</p>
          </section>
          ) : (<>
          {activityFilter === 'unread' && (
          <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-4 sm:mb-4 sm:h-8 sm:flex-nowrap">
                {activityToggle}
                {newSinceVisit.length > 0 && (
                  <button
                    type="button"
                    onClick={markUpdatesRead}
                    disabled={resolving === 'mark-read'}
                    className="text-xs text-ink-faint transition-colors hover:text-ink disabled:opacity-50"
                  >
                    {t('dashboard.markRead')}
                  </button>
                )}
              </div>
              {newSinceVisit.length === 0 ? (
                <div className="flex flex-col items-center py-8">
                  <svg viewBox="0 0 96 76" width="72" aria-hidden="true">
                    <rect x="8" y="10" width="48" height="30" fill="#F0EAEC" />
                    <rect x="18" y="18" width="48" height="30" fill="#A9C8DA" />
                    <rect x="28" y="26" width="48" height="30" fill="#3B1523" />
                    <circle cx="64" cy="48" r="15" fill="#fff" style={{ filter: 'drop-shadow(0 1px 3px rgba(21,26,35,0.14))' }} />
                    <path d="M57 48.5 62 53.5 71.5 43.5" stroke="#151A23" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <p className="mt-4 text-sm text-ink-faint">{t('dashboard.nothingNew')}</p>
                </div>
                ) : (
                <div className="divide-y divide-line-soft">
                  {(showAllUpdates ? newSinceVisit : newSinceVisit.slice(0, 10)).map((event: any) => {
                    const eventTime = event.source_timestamp || event.created_at;
                    const source = event.source || 'figma';
                    const expanded = expandedEvents.has(event.id);
                    return (
                      <div key={event.id} className="transition-colors hover:border-b-transparent [&:has(+_*:hover)]:border-b-transparent">
                        <div className="relative -mx-3 flex items-start gap-3 rounded-lg px-3 py-4 transition-colors hover:bg-fill">
                        <span className="w-16 flex-shrink-0 pt-0.5 text-xs tabular-nums text-ink-faint">
                          {formatRelative(eventTime)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <button type="button" onClick={() => toggleEventDetails(event.id)}
                            aria-expanded={expandedEvents.has(event.id)}
                            className="text-left text-sm font-medium text-ink after:absolute after:inset-0 after:content-['']">
                            {capitalize(emojify(event.decision_summary || event.reason || event.subject || ''))}
                          </button>
                          <p className="mt-0.5 truncate text-xs text-ink-muted">
                            {capitalize(event.subject)}
                            {event.status === 'pending' && (
                              <span className="text-ink-faint"> · {t('event.unconfirmed')}</span>
                            )}
                          </p>
                          {expandedEvents.has(event.id) && (
                            <div className="relative z-10 mt-2 rounded-lg bg-fill px-3 py-2 text-sm text-ink-secondary">
                              {event.content && <p className="whitespace-pre-wrap">{emojify(event.content)}</p>}
                              {event.source_url && <a href={event.source_url} target="_blank" rel="noopener noreferrer"
                                className="mt-2 inline-block underline underline-offset-4">{t('dashboard.viewSource')}</a>}
                              {!event.content && !event.source_url && <p>{t('dashboard.noEvidence')}</p>}
                            </div>
                          )}
                        </div>
                        <span className="flex flex-shrink-0 items-center gap-3 text-xs text-ink-faint">
                          {event.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={resolving === event.id}
                                onClick={() => confirmCandidate(event.id)}
                                className="relative z-10 rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink disabled:opacity-50"
                              >
                                {t('event.confirm')}
                              </button>
                              <button
                                type="button"
                                disabled={resolving === event.id}
                                onClick={() => rejectCandidate(event.id)}
                                className="relative z-10 rounded-full px-2 py-0.5 text-[11px] font-medium text-ink-faint transition-colors hover:text-ink disabled:opacity-50"
                              >
                                {t('event.dismiss')}
                              </button>
                            </>
                          )}
                          <span className="flex items-center gap-2.5">
                            {event.author && !isRawExternalId(event.author) && (
                              <span className="max-w-[84px] truncate">{event.author}</span>
                            )}
                            {source === 'figma' ? <FigmaIcon size={14} /> : source === 'slack' ? <SlackIcon size={14} /> : source === 'linear' ? <LinearIcon size={14} /> : source === 'telegram' ? <TelegramIcon size={14} /> : <RiFileTextLine size={12} className="text-green-600" />}
                          </span>
                        </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {newSinceVisit.length > 10 && (
                <button type="button" onClick={() => setShowAllUpdates(v => !v)} className="min-h-11 text-sm text-ink-muted hover:text-ink">
                  {showAllUpdates ? t('dashboard.showLess') : t('dashboard.showMore', { count: newSinceVisit.length - 10 })}
                </button>
              )}
            </section>
          )}

            {/* Activity */}
            {activityFilter === 'all' && (
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-4 sm:mb-4 sm:h-8 sm:flex-nowrap">
                {activityToggle}
                <div className="flex flex-shrink-0 gap-1 rounded-lg bg-fill/60 p-1 max-sm:w-full">
                  {PERIODS.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => handlePeriodChange(p.value)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors max-sm:flex-1 max-sm:py-1.5 ${
                        period === p.value
                          ? 'bg-white text-ink'
                          : 'text-ink-muted hover:text-ink-secondary'
                      }`}
                    >
                      {p.value === 'all' ? t('dashboard.periodAll') : p.label}
                    </button>
                  ))}
                </div>
              </div>

              {state.whatChanged.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-card bg-fill-soft px-6 py-12 text-center">
                  <RiHistoryLine size={28} className="text-ink-ghost" />
                  {state.currentState.length === 0 ? (
                    <p className="mt-3 text-sm text-ink-secondary">{t('dashboard.connectToSeeChanges')}</p>
                  ) : (
                    <>
                      <p className="mt-3 text-sm text-ink-secondary">
                        {period === 'all'
                          ? t('dashboard.noChangesAll')
                          : t('dashboard.noChangesPeriod', { period: t(`dashboard.${period}`) })}
                      </p>
                      <div className="mt-2.5 flex justify-center gap-4">
                        {period !== '7d' && (
                          <button onClick={() => handlePeriodChange('7d')} className="text-[13px] text-ink-muted underline-offset-4 transition hover:text-ink hover:underline">{t('dashboard.7d')}</button>
                        )}
                        {period !== '30d' && (
                          <button onClick={() => handlePeriodChange('30d')} className="text-[13px] text-ink-muted underline-offset-4 transition hover:text-ink hover:underline">{t('dashboard.30d')}</button>
                        )}
                        {period !== 'all' && (
                          <button onClick={() => handlePeriodChange('all')} className="text-[13px] text-ink-muted underline-offset-4 transition hover:text-ink hover:underline">{t('dashboard.all')}</button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div>
                  {displayDates.map((date) => (
                    <div key={date} className="mb-6">
                      <p className="mb-1 text-xs font-medium text-ink-faint">{date}</p>
                      <div className="divide-y divide-line-soft">
                        {groupedEvents[date].map((event: any) => {
                          const eventTime = event.source_timestamp || event.created_at;
                          const source = event.source || 'figma';
                          const showOriginal = event.content && !isDuplicateText(event.content, event.reason);
                          const expandable = Boolean(showOriginal || event.source_url);
                          const expanded = expandable && expandedEvents.has(event.id);
                          return (
                            <div key={event.id} className="transition-colors hover:border-b-transparent [&:has(+_*:hover)]:border-b-transparent">
                            <button
                              type="button"
                              aria-expanded={expandable ? expandedEvents.has(event.id) : undefined}
                              onClick={expandable ? () => toggleEventDetails(event.id) : undefined}
                              className={`-mx-2 w-[calc(100%+1rem)] rounded-lg px-2 py-2.5 text-left transition-colors ${expandable ? 'hover:bg-fill' : 'cursor-default'}`}
                            >
                              <div className="flex items-start gap-3">
                                <span className="w-10 flex-shrink-0 pt-0.5 text-xs tabular-nums text-ink-faint">
                                  {formatTime(eventTime)}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <span className="text-sm font-medium text-ink">{capitalize(event.reason)}</span>
                                  <span className="ml-2 text-xs text-ink-faint">
                                    {capitalize(event.subject)} · {event.action}
                                  </span>
                                </div>
                                <span className="flex flex-shrink-0 items-center gap-2.5 text-xs text-ink-faint">
                                  {event.author && !isRawExternalId(event.author) && (
                                    <span className="max-w-[84px] truncate">{event.author}</span>
                                  )}
                                  {source === 'figma' ? <FigmaIcon size={14} /> : source === 'slack' ? <SlackIcon size={14} /> : source === 'linear' ? <LinearIcon size={14} /> : source === 'telegram' ? <TelegramIcon size={14} /> : <RiFileTextLine size={12} className="text-green-600" />}
                                </span>
                              </div>
                            </button>
                              {expandedEvents.has(event.id) && expandable && (
                                <div className="mt-2 rounded-lg bg-fill px-3 py-2 text-sm text-ink-secondary">
                                  {showOriginal && (
                                    <>
                                      <p className="text-xs font-medium text-ink-faint">{t('dashboard.originalMessage')}</p>
                                      <p className="mt-1">{emojify(event.content)}</p>
                                    </>
                                  )}
                                  {event.source_url && (
                                    <a
                                      href={event.source_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="mt-2 inline-flex items-center gap-0.5 text-xs text-ink-muted underline-offset-4 transition hover:text-ink hover:underline"
                                    >
                                      {t('dashboard.viewSource')}
                                      <RiArrowRightUpLine size={13} />
                                    </a>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {hiddenCount > 0 && !expanded && (
                    <button
                      onClick={() => setExpanded(true)}
                      className="flex items-center gap-1 text-sm text-ink-muted underline-offset-4 transition hover:text-ink hover:underline"
                    >
                      {t('dashboard.showMore', { count: hiddenCount })}
                      <RiArrowDownSLine size={16} />
                    </button>
                  )}

                  {expanded && sortedDates.length > 2 && (
                    <button
                      onClick={() => setExpanded(false)}
                      className="flex items-center gap-1 text-sm text-ink-muted underline-offset-4 transition hover:text-ink hover:underline"
                    >
                      {t('dashboard.showLess')}
                      <RiArrowUpSLine size={16} />
                    </button>
                  )}
                </div>
              )}
            </section>
            )}
          </>)}

          </div>
        </div>

        {selectedFact && <div className="share-backdrop-enter fixed inset-0 z-[45] bg-black/30" onClick={() => setSelectedFactId(null)} />}
        {selectedFact && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        <style jsx>{`
          .drawer-panel { animation: klynt-drawer-y .28s cubic-bezier(.32,.72,0,1); }
          @keyframes klynt-drawer-y { from { transform: translateY(48px); } to { transform: translateY(0); } }
          @media (min-width: 1024px) {
            .drawer-panel { animation-name: klynt-drawer-x; }
          }
          @keyframes klynt-drawer-x { from { transform: translateX(48px); } to { transform: translateX(0); } }
        `}</style>
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="fact-drawer-title"
          tabIndex={-1}
          className="drawer-panel pointer-events-auto absolute inset-x-2 bottom-2 max-h-[85vh] overflow-y-auto overscroll-y-none rounded-card bg-white p-6 shadow-2xl outline-none lg:left-auto lg:top-2 lg:right-2 lg:bottom-2 lg:max-h-none lg:w-full lg:max-w-md"
        >
          <div className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-line-strong lg:hidden" />
          {selectedFact && selectedMeta && (
            <>
              <div className="mb-6 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id="fact-drawer-title" className="text-lg font-semibold text-ink">{capitalize(selectedFact.subject)}</h2>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[selectedStatus].pill}`}>
                      {selectedStatus === 'approved' && <RiCheckLine size={11} className="-mt-px text-emerald-600" />}
                      {t(`status.${selectedStatus}`)}
                    </span>
                    {selectedFact.current_value?.scope && (
                      <span className="text-xs text-ink-faint">{selectedFact.current_value.scope}</span>
                    )}
                  </div>
                  {(selectedHistory[0]?.previous_state || selectedHistory.length > 0) && (
                    <p className="mt-3 flex flex-wrap items-center text-xs text-ink-faint">
                      {selectedHistory[0]?.previous_state && (
                        <span>
                          {t('dashboard.previousState')}: {t(`status.${settledStatus(selectedHistory[0].previous_state?.toLowerCase())}`)}
                        </span>
                      )}
                      {selectedHistory[0]?.previous_state && selectedHistory.length > 0 && (
                        <span className="mx-1" aria-hidden="true">·</span>
                      )}
                      {selectedHistory.length > 0 && (
                        <span>
                          {selectedHistory.length} {tp(selectedHistory.length, 'plural.change')}
                          {(() => {
                            const people = new Set(selectedHistory.map((h: any) => h.author).filter(Boolean)).size;
                            return people > 1 ? (
                              <>
                                <span className="mx-1" aria-hidden="true">·</span>
                                {people} {tp(people, 'plural.person')}
                              </>
                            ) : null;
                          })()}
                        </span>
                      )}
                    </p>
                  )}
                </div>
                <button data-autofocus onClick={() => setSelectedFactId(null)} aria-label={t('auth.close')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-fill hover:text-ink-secondary">
                  <RiCloseLine size={20} />
                </button>
              </div>
              <div className="space-y-5 border-t border-line-soft pt-4">
                {selectedFact.current_state?.toLowerCase() === 'removed' && (
                  <div className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                    {t('conflict.state_change')}.
                  </div>
                )}

                <div>
                  <div className="relative ml-1 space-y-4 border-l border-line pl-4">
                    {groupedWhy.map((group: any) => (
                      <div key={group.id} className="relative">
                        <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-line-strong" />
                        <p className="text-xs text-ink-faint">
                          {formatDateTime(group.occurrences[0].decided_at || group.occurrences[0].created_at)}
                          {group.occurrences.length > 1 && ` · +${group.occurrences.length - 1}`}
                        </p>
                        <p className="mt-0.5 text-sm text-ink-secondary">
                          {group.reason ? capitalize(emojify(humanizeReason(group.reason))) : t('dashboard.noReason')}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
                          {group.source && (() => {
                            const url = group.occurrences[0].source_url;
                            const icon = group.source === 'figma' ? <FigmaIcon size={14} /> : group.source === 'slack' ? <SlackIcon size={14} /> : group.source === 'linear' ? <LinearIcon size={14} /> : group.source === 'telegram' ? <TelegramIcon size={14} /> : <RiFileTextLine size={12} className="text-green-500" />;
                            return url ? (
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t('dashboard.viewSource')}
                                title={t('dashboard.viewSource')}
                                className="flex items-center transition-opacity hover:opacity-60"
                              >
                                {icon}
                              </a>
                            ) : (
                              <span className="flex items-center">{icon}</span>
                            );
                          })()}
                          {group.decision_source === 'klynt' && group.decided_by_label ? (
                            <span>Klynt{group.decided_by_label.includes('@') ? '' : ` · ${group.decided_by_label}`}</span>
                          ) : group.author && !isRawExternalId(group.author) ? (
                            <span>{group.author}</span>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {state.conflicts.filter((c: any) => c.status === 'unresolved' &&
                  (c.previous_fact_id === selectedFact.id || normSubject(c.subject) === normSubject(selectedFact.subject))).map((c: any) => {
                  const actions = conflictActions(c.currentState, c.proposedEvent?.action, c.conflict_type);
                  const source = c.proposedEvent?.raw?.source;
                  const author = c.proposedEvent?.raw?.metadata?.author?.name || c.proposedEvent?.raw?.author_id;
                  const drawerBase = displayStatus(selectedFact, false, prevSettledFor(selectedFact));
                  const proposalText = c.proposedEvent?.action
                    ? (PROPOSED_LABELS[c.proposedEvent.action] || capitalize(c.proposedEvent.action))
                    : t('event.changed');
                  return (
                    <div key={c.id} className="rounded-panel border border-line bg-fill-soft p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-ink-muted">{t('dashboard.openQuestion')}</p>
                        {c.resolution !== 'needs_clarification' && (
                          <CardMenu>
                            <button onClick={() => resolveConflict(c.id, 'clarify')}
                              disabled={resolving === c.id}
                              className="flex min-h-9 w-full items-center rounded-lg px-3 py-2 text-left text-sm text-ink-secondary transition-colors hover:bg-fill disabled:opacity-50">
                              {t('dashboard.notSure')}
                            </button>
                            <p className="px-3 pb-1.5 pt-1 text-xs leading-relaxed text-ink-faint">
                              {t('decisionAction.clarificationHelp')}
                            </p>
                          </CardMenu>
                        )}
                      </div>
                      {/* Same "settled → proposed" line as on the grid card — the quote below
                          grounds it, the buttons resolve it. */}
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] leading-[1.55] text-ink-muted">
                        {['approved', 'inProgress', 'outOfScope'].includes(drawerBase) && (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            {t(`status.${drawerBase}`)}{selectedFact.current_value?.scope ? ` · ${selectedFact.current_value.scope}` : ''}
                            <RiArrowRightLine size={12} aria-hidden="true" className="shrink-0" />
                            <span className="sr-only"> → </span>
                          </span>
                        )}
                        <span className="text-ink">{proposalText}</span>
                      </p>
                      <blockquote className="mt-2 text-sm leading-relaxed text-ink-secondary">{c.proposedEvent?.raw?.content || c.description}</blockquote>
                      {(source || author) && (
                        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          {source && (
                            <span className="flex items-center">
                              {source === 'figma' ? <FigmaIcon size={14} /> : source === 'slack' ? <SlackIcon size={14} /> : source === 'linear' ? <LinearIcon size={14} /> : source === 'telegram' ? <TelegramIcon size={14} /> : <RiFileTextLine size={12} className="text-green-500" />}
                            </span>
                          )}
                          {author && !isRawExternalId(author) && author}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {c.resolution === 'needs_clarification' ? (
                          <>
                            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-amber-700">
                              <RiTimeLine size={13} aria-hidden="true" />{t('decisionAction.awaitingClarification')}
                            </span>
                            <button
                              onClick={() => resolveConflict(c.id, 'reopen')}
                              disabled={resolving === c.id}
                              className="inline-flex min-h-8 items-center gap-1.5 text-[13px] text-ink-muted underline-offset-4 transition-colors enabled:hover:text-ink enabled:hover:underline disabled:opacity-50"
                            >
                              {resolving === c.id && resolvingDecision === 'reopen' && (
                                <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />
                              )}
                              {t('dashboard.undo')}
                            </button>
                          </>
                        ) : (
                          <>
                            {actions.acceptKey && (
                              <button
                                onClick={() => resolveConflict(c.id, 'accept_new', c.proposedEvent?.action)}
                                disabled={resolving === c.id}
                                className="inline-flex min-h-8 max-w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-medium text-ink-secondary transition-colors enabled:hover:border-line-strong enabled:hover:text-ink disabled:opacity-50"
                              >
                                {resolving === c.id && resolvingDecision === 'accept_new' && (
                                  <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />
                                )}
                                {t(actions.acceptKey, { subject: c.subject })}
                              </button>
                            )}
                            {actions.keepKey && (
                              <button
                                onClick={() => resolveConflict(c.id, 'keep_current')}
                                disabled={resolving === c.id}
                                className="inline-flex min-h-8 max-w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-medium text-ink-secondary transition-colors enabled:hover:border-line-strong enabled:hover:text-ink disabled:opacity-50"
                              >
                                {resolving === c.id && resolvingDecision === 'keep_current' && (
                                  <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />
                                )}
                                {t(actions.keepKey, { subject: c.subject })}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

                {process.env.NEXT_PUBLIC_IMPACT_ANALYSIS_ENABLED === 'true' && (
                  <DecisionsToRevisit
                    key={`${state.projectId}:${selectedFact.id}`}
                    projectId={state.projectId}
                    factId={selectedFact.id}
                    onOpenFact={setSelectedFactId}
                  />
                )}
              </div>
            </>
          )}
        </div>
        </div>
        )}

      </main>
      <AppFooter />
      <NewProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
