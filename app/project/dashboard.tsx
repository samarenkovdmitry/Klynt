'use client';

import { useEffect, useRef, useState, useCallback, Fragment, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import TopNavigation from '@/components/TopNavigation';
import Avatar from '@/components/Avatar';
import NewProjectModal from '@/components/NewProjectModal';
import DecisionsToRevisit from '@/components/DecisionsToRevisit';
import { signalRouteStart } from '@/components/RouteProgress';
import { toast } from '@/components/Toaster';
import { FigmaIcon, SlackIcon, LinearIcon, TelegramIcon } from '@/components/icons/BrandIcons';
import { emojify } from 'node-emoji';
import { t, tp } from '@/lib/i18n';
import { conflictActions } from '@/lib/conflict-actions';
import { getEnabledConnectors, logoMarkSrc } from '@/lib/market';
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiArrowRightUpLine,
  RiArrowDownSLine,
  RiArrowUpSLine,


  RiCheckLine,
  RiAddLine,
  RiArrowGoBackLine,
  RiFileTextLine,
  RiCloseLine,
  RiTimeLine,
  RiInformationLine,
  RiQuestionMark,
  RiEditLine,
  RiLoader2Line,
  RiRepeatLine,
  RiProhibitedLine,
  RiQuestionLine,
  RiErrorWarningLine,
  RiLoader4Line,
  RiMoreLine,
  RiSearchLine,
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
  pendingCandidates?: any[];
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
  added: { bg: 'bg-status-info-bg', text: 'text-status-info', subject: 'text-status-info/85', body: 'text-status-info/70', muted: 'text-status-info/50', border: 'border-status-info/20' },
  modify: { bg: 'bg-status-wait-bg', text: 'text-status-wait', subject: 'text-status-wait/85', body: 'text-status-wait/70', muted: 'text-status-wait/50', border: 'border-status-wait/20' },
  modified: { bg: 'bg-status-wait-bg', text: 'text-status-wait', subject: 'text-status-wait/85', body: 'text-status-wait/70', muted: 'text-status-wait/50', border: 'border-status-wait/20' },
  removed: { bg: 'bg-status-bad-bg', text: 'text-status-bad', subject: 'text-status-bad/85', body: 'text-status-bad/70', muted: 'text-status-bad/50', border: 'border-status-bad/20' },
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
  approved:      { bar: 'bg-status-ok', pill: 'bg-status-ok-bg text-status-ok' },
  inProgress:    { bar: 'bg-status-info',    pill: 'bg-status-info-bg text-status-info' },
  needsDecision: { bar: 'bg-status-wait',   pill: 'bg-status-wait-bg text-status-wait' },
  disputed:      { bar: 'bg-status-bad',    pill: 'bg-status-bad-bg text-status-bad' },
  outOfScope:    { bar: 'bg-line-strong', pill: 'bg-fill text-ink-secondary' },
};
const STATUS_ICONS: Record<StatusKey, React.ComponentType<{ size?: number | string; className?: string }>> = {
  approved:      RiCheckLine,
  inProgress:    RiTimeLine,
  needsDecision: RiQuestionLine,
  disputed:      RiErrorWarningLine,
  outOfScope:    RiProhibitedLine,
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
          ? 'text-xs font-normal text-ink-faint'
          : 'text-[13px] font-semibold text-ink-secondary'
        }>{title}</h2>
        {right}
      </div>
      {meta && <div className="mt-2">{meta}</div>}
    </div>
  );
}

function CardMenu({ children, className = '' }: { children: ReactNode; className?: string }) {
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
    <details ref={ref} className={`group relative -my-1 ml-auto ${className}`}>
      <summary aria-label={t('dashboard.moreActions')}
        className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full text-ink-ghost transition duration-150 active:scale-[0.95] hover:text-ink-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-line-strong [&::-webkit-details-marker]:hidden">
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
  const bar = 'animate-pulse rounded-md bg-fill';
  const questionWidths = ['w-4/5', 'w-3/5', 'w-2/3'];
  const factWidths = ['w-1/3', 'w-2/5', 'w-1/4', 'w-1/3', 'w-1/5'];
  return (
    <div className="flex min-w-0 flex-col gap-y-8 sm:gap-y-14" aria-busy="true">
      <section aria-hidden="true">
        <div className={`mb-6 h-4 w-44 ${bar}`} />
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-3 pt-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:min-w-[76%] [&>*]:snap-start sm:mx-0 sm:px-0 sm:pb-0 sm:pt-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:[&>*]:min-w-0 lg:grid-cols-3">
          {questionWidths.map((w, i) => (
            <div key={i} className="flex min-h-[108px] flex-col rounded-card border border-line-soft bg-white p-4 sm:p-5">
              <div className={`h-4 ${w} ${bar}`} />
              <div className="mt-auto pt-2.5"><div className={`h-3 w-1/2 ${bar}`} /></div>
            </div>
          ))}
        </div>
      </section>
      <section aria-hidden="true">
        <div className={`mb-3 h-4 w-60 ${bar}`} />
        <div className="divide-y divide-line-soft rounded-card border border-line-soft bg-white">
          {factWidths.map((w, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className={`h-5 w-5 shrink-0 ${bar}`} />
              <div className={`h-3.5 ${w} ${bar}`} />
              <div className="flex-1" />
              <div className={`h-5 w-[76px] shrink-0 rounded-full ${bar}`} />
              <div className={`h-3 w-9 shrink-0 ${bar}`} />
            </div>
          ))}
          <div className="flex items-center justify-center px-4 py-3">
            <div className={`h-3.5 w-44 ${bar}`} />
          </div>
        </div>
      </section>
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
  const [feedVisible, setFeedVisible] = useState(14);
  const [feedExpanded, setFeedExpanded] = useState(false);
  const [seenEventIds, setSeenEventIds] = useState<Set<string>>(new Set());
  const [feedMask, setFeedMask] = useState('linear-gradient(to bottom, black 78%, transparent)');
  const [registryQuery, setRegistryQuery] = useState('');
  const [registryOpen, setRegistryOpen] = useState(false);
  const [clarifyOpen, setClarifyOpen] = useState(false);
  const [expandedWhyGroups, setExpandedWhyGroups] = useState<Set<string>>(new Set());
  const [showAllFacts, setShowAllFacts] = useState(false);
  const [showApproved, setShowApproved] = useState(false);
  const [showAllUpdates, setShowAllUpdates] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedFactId, setSelectedFactId] = useState<string | null>(null);
  const [factNavStack, setFactNavStack] = useState<string[]>([]);
  const [factNavDir, setFactNavDir] = useState<'fwd' | 'back'>('fwd');
  const [createOpen, setCreateOpen] = useState(false);
  const [creatingDemo, setCreatingDemo] = useState(false);
  const [sourcesSkipped, setSourcesSkipped] = useState(false);

  useEffect(() => {
    setSourcesSkipped(Boolean(
      selectedProjectId && localStorage.getItem(`klynt_skip_sources:${selectedProjectId}`),
    ));
  }, [selectedProjectId]);

  // Per-event "seen" marks for the feed: dots clear when a row is opened,
  // persisted locally per project — no read-all semantics involved.
  useEffect(() => {
    setSeenEventIds(new Set(JSON.parse(
      selectedProjectId ? localStorage.getItem(`klynt_feed_seen:${selectedProjectId}`) || '[]' : '[]',
    )));
  }, [selectedProjectId]);
  const markEventSeen = (id: string) => {
    if (!selectedProjectId) return;
    setSeenEventIds(prev => {
      const next = new Set(prev).add(id);
      localStorage.setItem(`klynt_feed_seen:${selectedProjectId}`, JSON.stringify([...next]));
      return next;
    });
  };
  const [actionError, setActionError] = useState<string | null>(null);
  const [visitBaseline, setVisitBaseline] = useState<number | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const registryRef = useRef<HTMLDivElement | null>(null);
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
    if (!selectedFactId && !clarifyOpen) return;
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
        setClarifyOpen(false);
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
  }, [selectedFactId, clarifyOpen]);

  useEffect(() => {
    if (!selectedFactId) {
      setFactNavStack([]);
      setFactNavDir('fwd');
    }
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
    setShowApproved(false);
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
    // Optimistic: apply the expected outcome now; the server write takes
    // ~1s of sequential DB round-trips and shouldn't gate the UI.
    const prevConflict = state?.conflicts.find((c: any) => c.id === conflictId);
    if (prevConflict) {
      const optimistic = decision === 'clarify'
        ? { ...prevConflict, resolution: 'needs_clarification', resolution_source: 'manual' }
        : decision === 'reopen'
          ? { ...prevConflict, resolution: null, resolution_source: null }
          : { ...prevConflict, status: 'resolved', resolution: 'Resolved manually', resolved_at: new Date().toISOString() };
      setState(prev => prev ? { ...prev, conflicts: prev.conflicts.map((c: any) => c.id === conflictId ? optimistic : c) } : null);
    }
    const rollback = () => {
      if (prevConflict) {
        setState(prev => prev ? { ...prev, conflicts: prev.conflicts.map((c: any) => c.id === conflictId ? prevConflict : c) } : null);
      }
    };
    try {
      const res = await fetch(`/api/conflicts/${conflictId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, newState }),
      });
      if (res.ok) {
        const { conflict } = await res.json();
        setState(prev => prev ? { ...prev, conflicts: prev.conflicts.map((c: any) => c.id === conflictId ? conflict : c) } : null);
        if (selectedProjectId) fetchData(period, selectedProjectId);
      } else {
        rollback();
        const data = await res.json();
        setActionError(data.error || t('dashboard.resolveFailed'));
      }
    } catch (err: any) {
      rollback();
      setActionError(err.message);
    } finally {
      setResolving(null);
      setResolvingDecision(null);
    }
  };

  const settleCandidate = async (eventId: string, action: 'confirm' | 'reject' | 'dismiss') => {
    setResolving(eventId);
    const snapshot = state;
    setState(prev => prev ? { ...prev, pendingCandidates: (prev.pendingCandidates || []).filter(c => c.id !== eventId) } : prev);
    try {
      const res = await fetch(`/api/candidates/${eventId}/${action}`, { method: 'POST' });
      if (res.ok) {
        if (action === 'dismiss') {
          toast(t('dashboard.candidateHidden'), {
            label: t('dashboard.undo'),
            onClick: async () => {
              await fetch(`/api/candidates/${eventId}/undismiss`, { method: 'POST' });
              if (selectedProjectId) fetchData(period, selectedProjectId);
            },
          });
        }
        if (selectedProjectId) fetchData(period, selectedProjectId);
      } else {
        const data = await res.json();
        setState(snapshot);
        setActionError(data.error || t('dashboard.resolveFailed'));
      }
    } catch (err: any) {
      setState(snapshot);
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
      <div className="tasa-root flex min-h-screen flex-col bg-app-bg" style={{ fontFamily: "'TASA Explorer', var(--font-switzer), sans-serif", letterSpacing: '-0.01em' }}>
        <TopNavigation projects={projects} selectedProjectId={selectedProjectId} activeItem="project" loading />
        {onboarding ? (
          <main className="flex flex-1 items-center justify-center px-4">
            <div className="flex items-center gap-3">
              <RiLoader4Line size={22} className="animate-spin text-ink-faint" aria-hidden="true" />
              <span role="status" className="text-xl font-medium text-ink">
                {justCreated ? t('dashboard.settingUpProject') : t('dashboard.loadingWorkspace')}
              </span>
            </div>
          </main>
        ) : (
          <main className="mx-auto w-full max-w-[980px] flex-1 px-3 pb-8 pt-5 sm:px-8 sm:pb-10 sm:pt-6">
            <ProjectSkeleton />
          </main>
        )}
      </div>
    );
  }
  if (error) return <div className="p-8 text-center text-red-500">Error: {error}</div>;
  if (projects.length === 0) {
    return (
      <div className="tasa-root flex min-h-screen flex-col bg-app-bg" style={{ fontFamily: "'TASA Explorer', var(--font-switzer), sans-serif", letterSpacing: '-0.01em' }}>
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
                className="rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)]"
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
      <div className="tasa-root flex min-h-screen flex-col bg-app-bg" style={{ fontFamily: "'TASA Explorer', var(--font-switzer), sans-serif", letterSpacing: '-0.01em' }}>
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
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                      {source === 'figma' ? <FigmaIcon size={22} /> : source === 'slack' ? <SlackIcon size={22} /> : source === 'linear' ? <LinearIcon size={22} /> : <TelegramIcon size={22} />}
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
                      className="shrink-0 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)]"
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

  const formatCompact = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'now';
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    if (d < 7) return `${d}d`;
    return `${Math.floor(d / 7)}w`;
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
  // LLM phrasing drifts between events and facts ("dark mode after launch" vs
  // "dark mode") — containment links them when equality fails.
  const subjectRelated = (a: string, b: string) => {
    const na = normSubject(a);
    const nb = normSubject(b);
    return na && nb && (na === nb || na.includes(nb) || nb.includes(na));
  };
  const factForEvent = (e: any) => state.currentState.find((f: any) => subjectRelated(f.subject, e.subject || ''));
  const openConflicts = state.conflicts.filter((c: any) => c.status !== 'resolved');
  const conflictForFact = (f: any) => openConflicts.find((c: any) =>
    c.previous_fact_id === f.id || normSubject(c.subject) === normSubject(f.subject));
  const conflictByEventId = new Map<string, any>();
  for (const c of state.conflicts || []) {
    if (c.proposedEvent?.id && !conflictByEventId.has(c.proposedEvent.id)) conflictByEventId.set(c.proposedEvent.id, c);
  }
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

  // Latest known source per fact — history arrives in chronological order,
  // so the last entry wins.
  const factSource = new Map<string, string>();
  for (const h of state.history || []) {
    if (h.fact_id && h.source) factSource.set(h.fact_id, h.source);
  }

  const registryQueryNorm = registryQuery.trim().toLowerCase();
  const sortedFacts = [...state.currentState]
    .sort((a: any, b: any) => new Date(b.last_updated_at || 0).getTime() - new Date(a.last_updated_at || 0).getTime());
  const registryFacts = sortedFacts
    .filter((f: any) => (!stateFilter || factStatus.get(f.id) === stateFilter)
      && (!registryQueryNorm || (f.subject || '').toLowerCase().includes(registryQueryNorm)));

  const newSinceVisit = (state.updatesSinceRead || []).filter((e: any, i: number, arr: any[]) =>
    arr.findIndex((x: any) => x.author === e.author && x.action === e.action && normSubject(x.subject) === normSubject(e.subject)) === i);
  const newEventIds = new Set(newSinceVisit.map((e: any) => e.id));
  const feedEvents = (state.recentEvents || []).filter((e: any, i: number, arr: any[]) =>
    e.status !== 'pending' &&
    arr.findIndex((x: any) => x.author === e.author && x.action === e.action && normSubject(x.subject) === normSubject(e.subject)) === i);
  const digestVerb = (e: any) => e.action === 'remove' ? 'requested removing'
    : e.action === 'add' ? 'proposed adding'
    : e.action === 'approve' ? 'approved'
    : e.action === 'modify' ? 'proposed changes to'
    : 'raised';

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
  const authorAvatarSrc = (name?: string | null) =>
    name && ['sara', 'priya', 'anna', 'john', 'mike', 'michael', 'maya'].includes(name.toLowerCase())
      ? `/avatars/${name.toLowerCase()}.jpg` : null;
  const avatarFor = (e: any) => e.avatar_url || authorAvatarSrc(e.author);
  const sourceIcon = (src?: string | null, size = 10) =>
    src === 'figma' ? <FigmaIcon size={size} />
      : src === 'slack' ? <SlackIcon size={size} />
      : src === 'linear' ? <LinearIcon size={size} />
      : src === 'telegram' ? <TelegramIcon size={size} />
      : src ? <RiFileTextLine size={size} className="text-green-600" /> : null;
  const sourceMeta = (src: string | null | undefined, channelName: string | null | undefined, url: string | null) => {
    const icon = src === 'klynt'
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={logoMarkSrc()} alt="Klynt" className="h-3.5 w-3.5" />
      : sourceIcon(src, 13);
    if (!icon) return null;
    return (
      <span className="group/srctip relative inline-flex h-5 w-5 shrink-0 items-center justify-center">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label={channelName ? `#${channelName}` : t('dashboard.viewSource')}
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center transition hover:scale-105">
            {icon}
          </a>
        ) : (
          <span className="inline-flex h-5 w-5 items-center justify-center">{icon}</span>
        )}
        {channelName && (
          <span aria-hidden="true"
            className="pointer-events-none absolute bottom-full left-0 z-50 mb-1.5 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] leading-none text-white opacity-0 shadow-float transition-opacity duration-150 group-hover/srctip:opacity-100">
            #{channelName}
          </span>
        )}
      </span>
    );
  };
  const whyTone = (state?: string | null) => {
    const s = (state || '').toLowerCase();
    if (s === 'approved') return { icon: <RiCheckLine size={17} />, cls: 'text-status-ok' };
    if (s === 'added') return { icon: <RiAddLine size={17} />, cls: 'text-status-ok' };
    if (s === 'modify' || s === 'modified') return { icon: <RiEditLine size={17} />, cls: 'text-status-ok' };
    if (s === 'removed' || s === 'rejected') return { icon: <RiCloseLine size={17} />, cls: 'text-ink-secondary' };
    if (s === 'reverted') return { icon: <RiArrowGoBackLine size={17} />, cls: 'text-status-wait' };
    if (s === 'disputed') return { icon: <RiQuestionMark size={17} />, cls: 'text-status-bad' };
    if (s === 'inprogress' || s === 'in_progress') return { icon: <RiLoader2Line size={17} />, cls: 'text-status-info' };
    if (s === 'outofscope' || s === 'out_of_scope') return { icon: <RiProhibitedLine size={17} />, cls: 'text-ink-secondary' };
    if (s === 'undecided' || s === 'needs_decision') return { icon: <RiQuestionMark size={17} />, cls: 'text-status-wait' };
    return { icon: <RiArrowRightLine size={17} />, cls: 'text-ink-faint' };
  };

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

  // Collapse repeated verdicts anywhere in the timeline, not only back-to-back
  // runs — "Accepted → Reverted → Accepted" reads as one flapping pair, so each
  // unique reason gets a single row with a ×N counter.
  const groupedWhy = selectedFact
    ? [...selectedHistory].reverse().reduce((acc: any[], h: any) => {
        const match = acc.find((g: any) => g.reason === h.reason && g.source === h.source && g.author === h.author && g.decision_source === h.decision_source && g.decided_by_label === h.decided_by_label);
        if (match) {
          match.occurrences.push(h);
          return acc;
        }
        acc.push({ ...h, occurrences: [h] });
        return acc;
      }, [])
    : [];

  const selectedConflicts = selectedFact
    ? state.conflicts.filter((c: any) => c.status === 'unresolved' &&
        (c.previous_fact_id === selectedFact.id || normSubject(c.subject) === normSubject(selectedFact.subject)))
    : [];

  const openFact = (id: string) => {
    if (selectedFactId) setFactNavStack(s => [...s, selectedFactId]);
    setFactNavDir('fwd');
    setSelectedFactId(id);
    drawerRef.current?.scrollTo({ top: 0 });
  };
  const goBackFact = () => {
    const prev = factNavStack[factNavStack.length - 1];
    if (!prev) return;
    setFactNavStack(s => s.slice(0, -1));
    setFactNavDir('back');
    setSelectedFactId(prev);
    drawerRef.current?.scrollTo({ top: 0 });
  };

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
    <div className="tasa-root flex min-h-screen flex-col bg-app-bg" style={{ fontFamily: "'TASA Explorer', var(--font-switzer), sans-serif", letterSpacing: '-0.01em' }}>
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

      <main className="relative flex-1">
        {newSinceVisit.length > 0 && (
          <section
            aria-label={t('dashboard.whileAway')}
            className="-mt-16 w-full rounded-b-[28px] pt-16"
            style={{
              background: [
                'radial-gradient(55% 85% at 18% 0%, rgba(169,200,218,0.45), transparent 70%)',
                'radial-gradient(45% 75% at 82% 15%, rgba(224,159,180,0.30), transparent 70%)',
                'radial-gradient(50% 60% at 50% 105%, rgba(255,255,255,0.65), transparent 70%)',
                'linear-gradient(140deg, #F4EEF0 0%, #EAEFF3 55%, #DCE5EC 100%)',
              ].join(', '),
            }}
          >
              <div
                className={`feed-scroll mx-auto mt-1 flex h-[250px] w-full max-w-[980px] flex-col overflow-y-auto px-2 pb-2 pt-4 text-base sm:pt-5 text-ink-secondary ${feedExpanded ? 'max-sm:h-[62vh]' : ''}`}
                style={{ maskImage: feedMask, WebkitMaskImage: feedMask }}
                onScroll={(ev) => {
                  const el = ev.currentTarget;
                  const horizontal = el.scrollWidth > el.clientWidth + 1;
                  const atStart = horizontal ? el.scrollLeft <= 8 : el.scrollTop <= 8;
                  const nearEnd = horizontal
                    ? el.scrollLeft + el.clientWidth > el.scrollWidth - 160
                    : el.scrollTop + el.clientHeight > el.scrollHeight - 160;
                  setFeedMask(horizontal
                    ? (atStart ? 'linear-gradient(to right, black 80%, transparent)' : 'linear-gradient(to right, transparent, black 10%, black 80%, transparent)')
                    : (atStart ? 'linear-gradient(to bottom, black 78%, transparent)' : 'linear-gradient(to bottom, transparent, black 16%, black 78%, transparent)'));
                  if (nearEnd) setFeedVisible(v => Math.min(v + 12, feedEvents.length));
                }}
              >
                {feedEvents.slice(0, feedVisible).map((e: any) => {
                  const changeFact = factForEvent(e);
                  const changeTime = e.source_timestamp || e.created_at;
                  const fresh = newEventIds.has(e.id) && !seenEventIds.has(e.id);
                  const eConflict = conflictByEventId.get(e.id);
                  const conflictPill = !eConflict ? null : eConflict.status !== 'resolved' ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white pl-1.5 pr-2 py-0.5 text-[11px] font-medium text-status-bad">
                      {(() => { const Icon = STATUS_ICONS.disputed; return <Icon size={13} />; })()}
                      {t('status.disputed')}
                    </span>
                  ) : eConflict.resolution?.startsWith('Kept') ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white pl-1.5 pr-2 py-0.5 text-[11px] font-medium text-ink-faint">
                      <RiCloseLine size={13} aria-hidden="true" />
                      {t('dashboard.declined')}
                    </span>
                  ) : null;
                  return (
                    <Fragment key={e.id}>
                      <button
                        type="button"
                        onClick={() => { markEventSeen(e.id); if (changeFact) setSelectedFactId(changeFact.id); }}
                        className={`block w-full rounded-xl px-3 py-2 text-left transition-colors hover:bg-black/[0.06] ${changeFact ? '' : 'cursor-default'}`}
                      >
                        <span className="mx-auto flex w-full max-w-[916px] items-center gap-3">
                        <span className="mr-2 flex w-8 shrink-0 items-center justify-center max-sm:hidden" title={e.channel_name ? `#${e.channel_name}` : undefined} aria-hidden="true">{sourceIcon(e.source, 16)}</span>
                        {e.author && (
                          <span className="inline-flex h-7 w-7 shrink-0">
                            {avatarFor(e)
                              ? <img src={avatarFor(e)} alt={e.author} className="h-full w-full rounded-full object-cover" />
                              : <Avatar name={e.author} className="text-[11px]" />}
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate">
                          {e.author && <span className="font-medium text-ink">{e.author}</span>}{' '}
                          <span className="text-ink-muted">{digestVerb(e)}</span>{' '}
                          <span className="font-medium text-ink">{capitalize(e.subject || t('dashboard.newSignal'))}</span>
                        </span>
                        {conflictPill}
                        {changeTime && (
                          <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-ink-faint max-sm:hidden">
                            <span className={`h-2 w-2 rounded-full ${fresh ? 'bg-unread' : 'opacity-0'}`} aria-hidden="true" />
                            {formatCompact(changeTime)}
                          </span>
                        )}
                        {changeTime && (
                          <span className="hidden shrink-0 items-center gap-2 text-xs tabular-nums text-ink-faint max-sm:flex">
                            <span className={`h-2 w-2 rounded-full ${fresh ? 'bg-unread' : 'opacity-0'}`} aria-hidden="true" />
                            {formatCompact(changeTime)}
                          </span>
                        )}
                        </span>
                      </button>
                    </Fragment>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setFeedExpanded(v => !v)}
                className="mx-auto mb-3 mt-1 hidden items-center gap-1 rounded-full px-5 py-2.5 text-sm text-ink-ghost transition duration-200 active:scale-[0.98] hover:bg-black/[0.06] hover:text-ink-faint max-sm:flex"
              >
                {feedExpanded ? <RiArrowUpSLine size={14} /> : <RiArrowDownSLine size={14} />}
                {feedExpanded ? 'Show less' : 'All activity'}
              </button>
          </section>
        )}
        <div className="mx-auto w-full max-w-[980px] px-3 pb-8 pt-5 sm:px-8 sm:pb-10 sm:pt-6">
        <div className={`flex flex-col gap-y-8 transition-opacity sm:gap-y-14 ${loading ? 'opacity-50' : ''}`}>
          {/* Single column: header → attention → decisions → activity. */}
          <div className="flex min-w-0 flex-col">
          <header>
          {(state.stats.pendingEvents || 0) > 0 && (
            <p role="status" className="text-xs text-ink-muted">
              {t('dashboard.processingEvents', { count: state.stats.pendingEvents || 0 })}
            </p>
          )}
          {actionError && <p role="alert" className="mt-3 text-sm text-red-700">{actionError}</p>}
          </header>
          </div>

          {/* Attention: open conflicts and questions first — that's why the
              user opened the page. */}
          <div className="min-w-0">
            <section>
              {unresolvedCount > 0 ? (
                <h1 className="mb-6 text-sm text-ink-faint">
                  {unresolvedCount === 1
                    ? t('dashboard.headlineOpenOne')
                    : t('dashboard.headlineOpen', { count: unresolvedCount })}
                </h1>
              ) : (state.stats.activeIntegrations || 0) > 0 ? (
                <p className="mb-6 text-sm text-ink-faint">{t('dashboard.headlineSettled')}</p>
              ) : null}
              {(state.stats.deadLettered || 0) > 0 && (
                <p className="mb-3 text-xs text-ink-faint">
                  {t('dashboard.failedEvents', { events: t((state.stats.deadLettered || 0) === 1 ? 'dashboard.eventCount' : 'dashboard.eventsCount', { count: state.stats.deadLettered || 0 }) })}
                </p>
              )}
              {unresolvedCount === 0 ? (
                (state.stats.activeIntegrations || 0) === 0 ? (
                  <div className="rounded-card bg-fill-soft p-5">
                    <p className="text-sm text-ink-muted">{t('dashboard.noQuestionsYet')}</p>
                    <p className="mt-1 text-[13px] leading-snug text-ink-faint">{t('dashboard.noQuestionsYetHint')}</p>
                  </div>
                ) : (
                <div className="flex items-center gap-4 rounded-card border border-line-soft bg-white p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-status-ok-bg text-status-ok">
                    <RiCheckLine size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{t('dashboard.allCaughtUp')}</p>
                    <p className="mt-0.5 text-[13px] leading-snug text-ink-faint">{t('dashboard.allCaughtUpHint')}</p>
                  </div>
                  {state.currentState.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRegistryOpen(true);
                        setTimeout(() => registryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
                      }}
                      className="shrink-0 text-[13px] font-medium text-ink-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
                    >
                      {t('dashboard.openRegistry')}
                    </button>
                  )}
                </div>
                )
              ) : (
                <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-3 pt-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:min-w-[76%] [&>*]:snap-start sm:mx-0 sm:px-0 sm:pb-0 sm:pt-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:[&>*]:min-w-0 lg:grid-cols-3">
                  {state.conflicts.filter((c: any) => c.status !== 'resolved').map((conflict: any) => {
                    const relatedFact = state.currentState.find((f: any) =>
                      f.id === conflict.previous_fact_id || normSubject(f.subject) === normSubject(conflict.subject));
                    const cardSource = conflict.proposedEvent?.raw?.source;
                    const cardAuthor = conflict.proposedEvent?.raw?.metadata?.author?.name || conflict.proposedEvent?.raw?.author_id;
                    const cardTime = conflict.proposedEvent?.raw?.timestamp || conflict.proposedEvent?.created_at;
                    const showAuthor = cardAuthor && !isRawExternalId(cardAuthor);
                    const proposalAction = conflict.proposedEvent?.action;
                    const questionKey = ['add', 'approve'].includes(proposalAction)
                      ? 'dashboard.leadQuestion.add'
                      : ['remove', 'reject'].includes(proposalAction)
                        ? 'dashboard.leadQuestion.remove'
                        : 'dashboard.leadQuestion.generic';
                    return (
                      <div
                        key={conflict.id}
                        role="group"
                        aria-labelledby={`question-${conflict.id}`}
                        onClick={() => {
                          if (relatedFact && !window.getSelection()?.toString()) setSelectedFactId(relatedFact.id);
                        }}
                        className={`group/card relative flex flex-col rounded-card border border-line-soft bg-white p-4 transition-colors hover:border-line-strong focus-within:border-line-strong sm:p-5 ${relatedFact ? 'cursor-pointer' : ''}`}
                      >
                        {conflict.resolution === 'needs_clarification' ? (
                          <p className="absolute -top-2.5 right-4 flex items-center gap-1 bg-white px-1.5 text-xs font-semibold leading-4 text-status-wait">
                            <RiTimeLine size={12} aria-hidden="true" />{t('decisionAction.awaitingClarification')}
                          </p>
                        ) : relatedFact && settledStatus(relatedFact.current_state) !== 'needsDecision' && (
                          <p className="absolute -top-2.5 right-4 bg-white px-1.5 text-xs font-semibold leading-4" title={t('dashboard.currentRecord')}>
                            <span className="font-normal text-ink-ghost">{t('dashboard.currentPrefix')}</span>
                            <span className={`${{ approved: 'text-status-ok', inProgress: 'text-status-info', outOfScope: 'text-ink-faint' }[settledStatus(relatedFact.current_state) as 'approved' | 'inProgress' | 'outOfScope']}`}>
                              {t(`status.${settledStatus(relatedFact.current_state)}`)}
                            </span>
                          </p>
                        )}
                        <h2 id={`question-${conflict.id}`} className="max-w-2xl break-words text-base font-medium leading-snug text-ink">
                          {conflict.question || conflict.proposedEvent?.decision_summary || t(questionKey, { subject: capitalize(conflict.subject) })}
                        </h2>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 pt-2.5 text-xs">
                          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-ink-muted">
                            {cardSource === 'figma' ? <FigmaIcon size={13} /> : cardSource === 'slack' ? <SlackIcon size={13} /> : cardSource === 'linear' ? <LinearIcon size={13} /> : cardSource === 'telegram' ? <TelegramIcon size={13} /> : cardSource ? <RiFileTextLine size={11} className="text-green-500" /> : null}
                            <span>
                              {showAuthor && t('dashboard.raisedBy', { author: cardAuthor })}
                              {showAuthor && cardTime && ' · '}
                              {cardTime && <span className="text-ink-faint">{formatRelative(cardTime)}</span>}
                            </span>
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
                  {state.conflicts.some((c: any) => c.status === 'resolved') && (
                    <details className="group mt-5 space-y-0.5">
                      <summary className="flex cursor-pointer list-none items-center gap-1.5 py-2 text-sm text-ink-faint transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
                        <RiArrowRightSLine size={14} aria-hidden="true" className="shrink-0 text-ink-ghost transition-transform duration-150 group-open:rotate-90" />
                        {t('dashboard.resolvedQuestions')}
                        <span className="text-ink-ghost">{state.conflicts.filter((c: any) => c.status === 'resolved').length}</span>
                      </summary>
                      <div className="mt-2 rounded-card border border-line-soft bg-white p-1.5">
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
                          <div key={conflict.id} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-fill-soft">
                            <RiCheckLine size={14} className="shrink-0 text-status-ok" />
                            <button
                              type="button"
                              onClick={() => rFact && setSelectedFactId(rFact.id)}
                              disabled={!rFact}
                              className="min-w-0 flex-1 truncate text-left text-sm text-ink-secondary enabled:hover:text-ink disabled:cursor-default"
                            >
                              {capitalize(conflict.subject)}
                              {detail && <span className="text-ink-faint"> · {detail}</span>}
                            </button>
                            {conflict.resolved_at && (
                              <span className="shrink-0 text-xs text-ink-ghost">{formatRelative(conflict.resolved_at)}</span>
                            )}
                            <button
                              onClick={() => unresolveConflict(conflict.id)}
                              disabled={resolving === conflict.id}
                              className="shrink-0 text-xs font-medium text-ink-faint transition-colors hover:text-ink-secondary disabled:opacity-50"
                            >
                              {resolving === conflict.id ? t('dashboard.updating') : t('dashboard.undo')}
                            </button>
                          </div>
                          );
                        })}
                      </div>
                    </details>
                  )}
                  {(state.pendingCandidates || []).length > 0 && (
                    <button
                      type="button"
                      onClick={() => setClarifyOpen(true)}
                      className="mt-8 flex w-full items-center gap-1.5 py-2 text-left text-sm text-ink-faint sm:mt-14 transition-colors hover:text-ink"
                    >
                      {t('dashboard.clarifyEyebrow')}
                      <span className="text-ink-ghost">{(state.pendingCandidates || []).length}</span>
                      <RiArrowRightSLine size={14} aria-hidden="true" className="shrink-0 text-ink-ghost" />
                    </button>
                  )}
                  {state.currentState.length > 0 && (
                    <section ref={registryRef} aria-label={t('dashboard.allDecisions')} className="mt-8 sm:mt-14">
                      <div className="flex items-baseline gap-4 py-2">
                        <span className="text-sm text-ink-faint">
                          {t('dashboard.registryCounts', {
                            decisions: t(state.currentState.length === 1 ? 'dashboard.decisionCount' : 'dashboard.decisionsCount', { count: state.currentState.length }),
                            sources: t(activeSources.length === 1 ? 'dashboard.sourceCount' : 'dashboard.sourcesCount', { count: activeSources.length }),
                          })}
                          {latestSourceCheck && (
                            <span className="text-ink-ghost"> · {t('dashboard.checkedAt', { when: formatRelative(latestSourceCheck) })}</span>
                          )}
                        </span>
                      </div>
                      <div className="mt-3 divide-y divide-line-soft rounded-card border border-line-soft bg-white">
                      {registryOpen && (
                        <div className="flex flex-wrap items-center gap-x-1 gap-y-2 px-4 py-3">
                          {(['all', 'approved', 'inProgress', 'needsDecision', 'disputed', 'outOfScope'] as const)
                            .filter((k) => k === 'all' || stateCounts[k] > 0)
                            .map((k) => {
                              const active = (k === 'all' && !stateFilter) || stateFilter === k;
                              return (
                                <button
                                  key={k}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => setStateFilter(k === 'all' ? null : k)}
                                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition duration-200 active:scale-[0.98] ${active ? 'bg-ink text-white' : 'text-ink-faint hover:bg-fill-soft hover:text-ink-secondary'}`}
                                >
                                  {k === 'all' ? t('dashboard.filterAll') : t(`status.${k}`)}
                                </button>
                              );
                            })}
                          <div className="ml-3 flex min-w-48 flex-1 items-center gap-2 rounded-xl bg-fill-soft px-3 py-2 text-sm">
                            <RiSearchLine size={15} aria-hidden="true" className="shrink-0 text-ink-faint" />
                            <input
                              type="search"
                              aria-label={t('dashboard.searchRegistry')}
                              value={registryQuery}
                              onChange={(e) => setRegistryQuery(e.target.value)}
                              placeholder={t('dashboard.searchRegistry')}
                              className="w-full bg-transparent text-ink outline-none placeholder:text-ink-faint"
                            />
                            {registryQuery && (
                              <button
                                type="button"
                                onClick={() => setRegistryQuery('')}
                                aria-label={t('auth.close')}
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-white hover:text-ink-secondary"
                              >
                                <RiCloseLine size={13} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                        {(registryOpen ? registryFacts : sortedFacts.slice(0, 5)).map((fact: any) => {
                          const fStatus = factStatus.get(fact.id) || 'needsDecision';
                          const fSource = factSource.get(fact.id);
                          return (
                            <button
                              key={fact.id}
                              type="button"
                              onClick={() => setSelectedFactId(fact.id)}
                              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors first:rounded-t-card last:rounded-b-card hover:bg-fill-soft focus-visible:bg-fill-soft focus-visible:outline-none"
                            >
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center text-ink-faint">
                                {fSource === 'figma' ? <FigmaIcon size={14} /> : fSource === 'slack' ? <SlackIcon size={14} /> : fSource === 'linear' ? <LinearIcon size={14} /> : fSource === 'telegram' ? <TelegramIcon size={14} /> : null}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-sm text-ink">{capitalize(fact.subject)}</span>
                              <span className={`inline-flex shrink-0 items-center gap-1 rounded-full pl-1.5 pr-2 py-0.5 text-[11px] font-medium ${STATUS_COLORS[fStatus].pill}`}>
                                {(() => { const Icon = STATUS_ICONS[fStatus]; return <Icon size={13} />; })()}
                                {t(`status.${fStatus}`)}
                              </span>
                              {fact.last_updated_at && (
                                <span className="shrink-0 text-xs text-ink-ghost">{formatRelative(fact.last_updated_at)}</span>
                              )}
                            </button>
                          );
                        })}
                        {registryOpen && registryFacts.length === 0 && (
                          <p className="px-4 py-6 text-center text-sm text-ink-faint">{t('dashboard.noResults')}</p>
                        )}
                        {!registryOpen && sortedFacts.length > 5 && (
                          <button
                            type="button"
                            onClick={() => setRegistryOpen(true)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-b-card px-4 py-3 text-sm font-medium text-ink-muted transition-colors hover:bg-fill-soft hover:text-ink"
                          >
                            {t('dashboard.allDecisions')}
                            <span className="text-ink-ghost">{sortedFacts.length}</span>
                            <RiArrowRightSLine size={14} aria-hidden="true" className="shrink-0 rotate-90 text-ink-faint" />
                          </button>
                        )}
                        {registryOpen && (
                          <button
                            type="button"
                            onClick={() => { setRegistryOpen(false); setRegistryQuery(''); setStateFilter(null); }}
                            className="flex w-full items-center justify-center gap-1.5 rounded-b-card px-4 py-3 text-sm font-medium text-ink-muted transition-colors hover:bg-fill-soft hover:text-ink"
                          >
                            {t('dashboard.showLess')}
                            <RiArrowRightSLine size={14} aria-hidden="true" className="shrink-0 -rotate-90 text-ink-faint" />
                          </button>
                        )}
                      </div>
                    </section>
                  )}
            </section>
          </div>
        </div>

        {selectedFact && <div className="share-backdrop-enter fixed inset-0 z-[45] bg-black/30" onClick={() => setSelectedFactId(null)} />}
        {selectedFact && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        <div className="pointer-events-auto absolute inset-x-2 bottom-2 max-h-[85vh] lg:inset-y-2 lg:left-auto lg:right-2 lg:max-h-none lg:w-full lg:max-w-md">
          <button data-autofocus onClick={() => setSelectedFactId(null)} aria-label={t('auth.close')}
            className="absolute -top-11 left-1/2 z-10 flex h-9 w-9 -translate-x-1/2 animate-[drawer-in-y_.28s_cubic-bezier(.32,.72,0,1)] items-center justify-center rounded-full bg-white text-ink-secondary shadow-float transition hover:text-ink lg:-left-11 lg:top-5 lg:translate-x-0 lg:animate-[drawer-in-x_.28s_cubic-bezier(.32,.72,0,1)]">
            <RiCloseLine size={18} />
          </button>
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="fact-drawer-title"
          tabIndex={-1}
          className="drawer-panel h-full max-h-[inherit] overflow-y-auto overscroll-y-none rounded-card bg-white p-6 shadow-2xl outline-none"
        >
          <div className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-line-strong lg:hidden" />
          {selectedFact && selectedMeta && (
            <div key={selectedFact.id} className={
              factNavDir === 'back' ? 'animate-[fact-in-back_.22s_ease-out]'
                : factNavStack.length > 0 ? 'animate-[fact-in-fwd_.22s_ease-out]' : ''}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {factNavStack.length > 0 && (
                    <button type="button" onClick={goBackFact}
                      className="mb-2 inline-flex items-center gap-1 text-xs text-ink-faint transition hover:text-ink-secondary">
                      <RiArrowLeftLine size={13} aria-hidden="true" /> {t('dashboard.back')}
                    </button>
                  )}
                  <h2 id="fact-drawer-title" className="text-xl font-semibold leading-snug text-ink">
                    {capitalize(selectedFact.subject)}
                    {selectedFact.current_value?.scope && (
                      <span className="mt-0.5 block text-base font-normal text-ink">{t('dashboard.scopePrefix')} {selectedFact.current_value.scope}</span>
                    )}
                  </h2>
                </div>
                <span className={`mt-0.5 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full pl-3 pr-3.5 text-[13px] font-medium ${STATUS_COLORS[selectedStatus].pill}`}>
                  {(() => { const Icon = STATUS_ICONS[selectedStatus]; return <Icon size={16} />; })()}
                  {t(`status.${selectedStatus}`)}
                </span>
              </div>
              {selectedFact.current_state?.toLowerCase() === 'removed' && (
                <div className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                  {t('conflict.state_change')}.
                </div>
              )}
              <div>
                <div className="mt-4 pt-2 pb-5">
                  <p className="mb-4 text-xs font-normal text-ink-faint">
                    {selectedHistory.length + selectedConflicts.length} {tp(selectedHistory.length + selectedConflicts.length, 'plural.change')}
                  </p>
                  <div>
                    {groupedWhy.map((group: any, gi: number) => {
                      const url = group.occurrences.find((o: any) => o.source_url)?.source_url || null;
                      const isKlynt = group.decision_source === 'klynt';
                      const avatarSrc = isKlynt ? null : (group.avatar_url || authorAvatarSrc(group.author));
                      const isLatest = gi === groupedWhy.length - 1 && selectedStatus !== 'disputed';
                      return (
                      <div key={group.id} className="relative flex items-start gap-2.5 py-3.5 first:pt-0 last:pb-0">
                        {gi > 0 && <span aria-hidden="true" className="absolute left-[30px] right-0 top-0 border-t border-line-soft" />}
                        {(() => {
                          const tone = whyTone(group.new_state);
                          const meta = sourceMeta(isKlynt ? 'klynt' : group.source, group.channel_name, url);
                          return meta || (
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center ${isLatest ? tone.cls : 'text-ink-ghost'}`} aria-hidden="true">
                              {tone.icon}
                            </span>
                          );
                        })()}
                        <div className="min-w-0 flex-1">
                        <p className="text-sm leading-5 text-ink-secondary">
                          {group.reason ? capitalize(emojify(humanizeReason(group.reason))) : t('dashboard.noReason')}
                        </p>
                        <p className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs">
                          {isKlynt && group.decided_by_label ? (
                            <span className="self-center font-medium text-ink-secondary">
                              {t('dashboard.byKlynt')}{group.decided_by_label.includes('@') ? '' : ` · ${group.decided_by_label}`}
                            </span>
                          ) : group.author && !isRawExternalId(group.author) ? (
                            <span className="inline-flex items-center gap-1.5 self-center font-medium text-ink-secondary">
                              <span className="inline-flex h-4 w-4 shrink-0 translate-y-px">
                                {avatarSrc
                                  // eslint-disable-next-line @next/next/no-img-element
                                  ? <img src={avatarSrc} alt={group.author} className="h-full w-full rounded-full object-cover" />
                                  : <Avatar name={group.author} className="text-[8px]" />}
                              </span>
                              {group.author}
                            </span>
                          ) : null}
                          <span className="ml-auto tabular-nums text-ink-faint">
                            {formatDateTime(group.occurrences[group.occurrences.length - 1].decided_at || group.occurrences[group.occurrences.length - 1].created_at)}
                          </span>
                          {group.occurrences.length > 1 && (
                            <button
                              type="button"
                              aria-expanded={expandedWhyGroups.has(group.id)}
                              onClick={() => setExpandedWhyGroups(prev => {
                                const next = new Set(prev);
                                if (next.has(group.id)) next.delete(group.id); else next.add(group.id);
                                return next;
                              })}
                              className="-ml-2 inline-flex items-center gap-1 self-center rounded-full bg-fill-soft px-1.5 py-0.5 text-xs text-ink-faint transition-colors hover:bg-black/[0.06] hover:text-ink-secondary"
                            >
                              <RiRepeatLine size={11} aria-hidden="true" />{group.occurrences.length}
                            </button>
                          )}
                        </p>
                        {expandedWhyGroups.has(group.id) && (
                          <ol className="mt-2.5 space-y-0.5 text-xs text-ink-ghost">
                            {group.occurrences.map((occ: any) => (
                              <li key={occ.id} className="tabular-nums">
                                {formatDateTime(occ.decided_at || occ.created_at)}
                              </li>
                            ))}
                          </ol>
                        )}
                        </div>
                      </div>
                      );
                    })}
                    {selectedConflicts.map((c: any) => {
                      const actions = conflictActions(c.currentState, c.proposedEvent?.action, c.conflict_type);
                      const source = c.proposedEvent?.raw?.source;
                      const author = c.proposedEvent?.raw?.metadata?.author?.name || c.proposedEvent?.raw?.author_id;
                      const drawerBase = displayStatus(selectedFact, false, prevSettledFor(selectedFact));
                      const proposalText = c.proposedEvent?.action
                        ? (PROPOSED_LABELS[c.proposedEvent.action] || capitalize(c.proposedEvent.action))
                        : t('event.changed');
                      const tone = whyTone('disputed');
                      return (
                        <div key={c.id} className="relative flex items-start gap-2.5 py-3.5 last:pb-0">
                          {groupedWhy.length > 0 && <span aria-hidden="true" className="absolute left-[30px] right-0 top-0 border-t border-line-soft" />}
                          {sourceMeta(source, c.proposedEvent?.channel_name, c.proposedEvent?.source_url) || (
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center ${tone.cls}`} aria-hidden="true">
                              {tone.icon}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm leading-5 text-ink-secondary">
                                {['approved', 'inProgress', 'outOfScope'].includes(drawerBase) && (
                                  <span className="inline-flex items-center gap-1 whitespace-nowrap text-ink-faint">
                                    {t(`status.${drawerBase}`)}{selectedFact.current_value?.scope ? ` ${t('dashboard.scopePrefix')} ${selectedFact.current_value.scope}` : ''}
                                    <RiArrowRightLine size={12} aria-hidden="true" className="shrink-0" />
                                    <span className="sr-only"> → </span>
                                  </span>
                                )}
                                <span className="text-ink">{proposalText}</span>
                              </p>
                              {c.resolution !== 'needs_clarification' && (
                                <CardMenu className="-mr-2">
                                  <button onClick={() => resolveConflict(c.id, 'clarify')}
                                    disabled={resolving === c.id}
                                    className="flex min-h-9 w-full items-center rounded-full px-3 py-2 text-left text-sm text-ink-secondary transition-colors hover:bg-fill disabled:opacity-50">
                                    {t('dashboard.notSure')}
                                  </button>
                                  <p className="px-3 pb-1.5 pt-1 text-xs leading-relaxed text-ink-faint">
                                    {t('decisionAction.clarificationHelp')}
                                  </p>
                                </CardMenu>
                              )}
                            </div>

                            <blockquote className="mt-3 rounded-2xl rounded-tl-sm bg-fill-soft px-3.5 py-2.5 text-sm leading-relaxed text-ink">{c.proposedEvent?.raw?.content || c.description}</blockquote>
                            {(author || c.proposedEvent?.channel_name || c.proposedEvent?.raw?.timestamp) && (
                              <p className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs">
                                {author && !isRawExternalId(author) && (
                                  <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                                    <span className="inline-flex h-4 w-4 shrink-0 translate-y-px">
                                      {(() => {
                                        const pAvatar = c.proposedEvent?.author_avatar || authorAvatarSrc(author);
                                        return pAvatar
                                          // eslint-disable-next-line @next/next/no-img-element
                                          ? <img src={pAvatar} alt={author} className="h-full w-full rounded-full object-cover" />
                                          : <Avatar name={author} className="text-[8px]" />;
                                      })()}
                                    </span>
                                    {author}
                                  </span>
                                )}


                                {c.proposedEvent?.raw?.timestamp && (
                                  <span className="ml-auto tabular-nums text-ink-faint">{formatDateTime(c.proposedEvent.raw.timestamp)}</span>
                                )}
                              </p>
                            )}

                            <div className="mt-5 flex flex-wrap items-center gap-2">
                        {c.resolution === 'needs_clarification' ? (
                          <>
                            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-status-wait">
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
                                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:opacity-50"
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
                                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink-secondary transition duration-200 active:scale-[0.98] hover:border-line-strong hover:text-ink disabled:opacity-50"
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
                        </div>
                      );
                    })}
                  </div>
                </div>

                {process.env.NEXT_PUBLIC_IMPACT_ANALYSIS_ENABLED === 'true' && (
                  <DecisionsToRevisit
                    key={`${state.projectId}:${selectedFact.id}`}
                    projectId={state.projectId}
                    factId={selectedFact.id}
                    onOpenFact={openFact}
                  />
                )}
              </div>
            </div>
          )}
        </div>
        </div>
        </div>
        )}
        </div>

        {clarifyOpen && (state.pendingCandidates || []).length > 0 && (
          <div className="share-backdrop-enter fixed inset-0 z-[45] bg-black/30" onClick={() => setClarifyOpen(false)} />
        )}
        {clarifyOpen && (state.pendingCandidates || []).length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        <div className="pointer-events-auto absolute inset-x-2 bottom-2 max-h-[85vh] lg:inset-y-2 lg:left-auto lg:right-2 lg:max-h-none lg:w-full lg:max-w-md">
          <button data-autofocus onClick={() => setClarifyOpen(false)} aria-label={t('auth.close')}
            className="absolute -top-11 left-1/2 z-10 flex h-9 w-9 -translate-x-1/2 animate-[drawer-in-y_.28s_cubic-bezier(.32,.72,0,1)] items-center justify-center rounded-full bg-white text-ink-secondary shadow-float transition hover:text-ink lg:-left-11 lg:top-5 lg:translate-x-0 lg:animate-[drawer-in-x_.28s_cubic-bezier(.32,.72,0,1)]">
            <RiCloseLine size={18} />
          </button>
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="clarify-drawer-title"
          tabIndex={-1}
          className="drawer-panel h-full max-h-[inherit] overflow-y-auto overscroll-y-none rounded-card bg-white p-6 shadow-2xl outline-none"
        >
          <div className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-line-strong lg:hidden" />
          <div className="min-w-0">
            <h2 id="clarify-drawer-title" className="text-xl font-semibold leading-snug text-ink">{t('dashboard.clarifyEyebrow')}</h2>
            <p className="mt-1.5 text-sm leading-snug text-ink-muted">{t('dashboard.clarifyHint')}</p>
          </div>
          <div className="mt-4 pt-2">
            {(state.pendingCandidates || []).map((cand: any, ci: number) => (
              <div key={cand.id} className="relative flex items-start gap-2.5 py-3.5 first:pt-0 last:pb-0">
                {ci > 0 && <span aria-hidden="true" className="absolute left-[30px] right-0 top-0 border-t border-line-soft" />}
                {sourceMeta(cand.source, cand.channel_name, cand.source_url || null)}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm leading-5 text-ink">
                      «{capitalize(cand.subject || '')}» — {t('dashboard.clarifyIsDecision')}
                    </h3>
                    <span className="flex shrink-0 items-center gap-2.5">
                      {cand.timestamp && (
                        <span className="text-xs tabular-nums text-ink-faint">{formatRelative(cand.timestamp)}</span>
                      )}
                      <CardMenu className="-mr-2">
                        <button
                          type="button"
                          onClick={() => settleCandidate(cand.id, 'dismiss')}
                          disabled={resolving === cand.id}
                          className="flex min-h-9 w-full items-center rounded-full px-3 py-2 text-left text-sm text-ink-secondary transition-colors hover:bg-fill disabled:opacity-50">
                          {t('dashboard.dismiss')}
                        </button>
                      </CardMenu>
                    </span>
                  </div>
                  {cand.content && (
                    <blockquote className="mt-3 rounded-2xl rounded-tl-sm bg-fill-soft px-3.5 py-2.5 text-sm leading-relaxed text-ink">
                      {cand.content}
                    </blockquote>
                  )}
                  {cand.author && !isRawExternalId(cand.author) && cand.author !== 'Klynt' && (
                    <p className="mt-2.5 flex items-center text-xs">
                      <span className="inline-flex items-center gap-1.5 self-center text-ink-faint">
                        <span className="inline-flex h-4 w-4 shrink-0 translate-y-px">
                          {(() => {
                            const cAvatar = cand.author_avatar || authorAvatarSrc(cand.author);
                            return cAvatar
                              // eslint-disable-next-line @next/next/no-img-element
                              ? <img src={cAvatar} alt={cand.author} className="h-full w-full rounded-full object-cover" />
                              : <Avatar name={cand.author} className="text-[8px]" />;
                          })()}
                        </span>
                        {cand.author}
                      </span>
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => settleCandidate(cand.id, 'confirm')}
                      disabled={resolving === cand.id}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                    >
                      {resolving === cand.id && <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />}
                      {t('dashboard.yesAgreed')}
                    </button>
                    <button
                      type="button"
                      onClick={() => settleCandidate(cand.id, 'reject')}
                      disabled={resolving === cand.id}
                      className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink-secondary transition duration-200 active:scale-[0.98] hover:border-line-strong hover:text-ink disabled:opacity-50"
                    >
                      {t('dashboard.justProposal')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
        </div>
        )}

      </main>
      <NewProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
