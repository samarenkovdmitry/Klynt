'use client';

import { useEffect, useState } from 'react';
import { RiArrowRightUpLine } from '@remixicon/react';
import type { ImpactEvidence, ImpactRecord } from '@/lib/ai/impact-analysis';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Copy belongs to this experimental drawer surface; both deployments use it.
const copy = {
  en: {
    title: 'Decisions to revisit', intro: 'A recent change may affect earlier agreements.',
    target: 'Open area', previous: 'Earlier decision', newSignal: 'New signal', why: 'Why revisit', sources: 'Evidence and connection',
    event: 'New signal', connection: 'Dependency', reconsider: 'Reconsider', unrelated: 'Not related',
    marked: 'Marked for review', dismissed: 'Dismissed for this change', saving: 'Saving…',
    advisory: 'Suggestions only. Existing approvals stay unchanged.',
    loadError: 'Could not load recommendations. Try again.', retry: 'Retry',
    error: 'Could not complete the check. Try again.',
    history_limit: 'This project exceeds the current pilot history limit. No partial analysis was performed.',
    rate_limited: 'The check limit has been reached. Try again in an hour.',
    outdated: 'This recommendation changed. Reload it before making a decision.',
    reviewed: 'Reviewed suggestions',
  },
};

type Data = { recommendations: ImpactRecord[] };

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US',
    { day: 'numeric', month: 'short', year: 'numeric' });

function Evidence({ evidence, quote }: { evidence: ImpactEvidence; quote: string }) {
  return (
    <div className="rounded-xl bg-fill-soft px-3 py-2">
      <blockquote className="whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary">{quote}</blockquote>
      <div className="mt-2 flex flex-wrap gap-x-2 text-xs text-ink-faint">
        {evidence.url ? (
          <a href={evidence.url} target="_blank" rel="noopener noreferrer" className="underline-offset-4 transition hover:text-ink hover:underline">
            {evidence.source} ↗
          </a>
        ) : <span>{evidence.source}</span>}
        {evidence.author && <span>{evidence.author}</span>}
        <time dateTime={evidence.timestamp} className="tabular-nums">{fmtDate(evidence.timestamp)}</time>
      </div>
    </div>
  );
}

export default function DecisionsToRevisit({
  projectId, factId, onOpenFact,
}: { projectId: string; factId: string; onOpenFact: (id: string) => void }) {
  const C = copy.en;
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const endpoint = `/api/impact?projectId=${encodeURIComponent(projectId)}&factId=${encodeURIComponent(factId)}`;
  const errorText = (code?: string) =>
    code === 'history_limit' || code === 'rate_limited' || code === 'outdated' ? C[code] : C.error;

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal })
      .then(async res => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'load_failed');
        setData(body);
        setError('');
      })
      .catch(e => { if (!controller.signal.aborted) setError(e.message === 'history_limit' ? C.history_limit : C.loadError); });
    return () => controller.abort();
  }, [endpoint, reload, C]);

  async function submit(body: Record<string, string>, key: string) {
    setBusy(key);
    setError('');
    try {
      const response = await fetch(endpoint, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) { setError(errorText(result.error)); return; }
      setData(previous => previous ? { ...previous, recommendations: result.recommendations } : null);
    } catch {
      setError(C.error);
    } finally {
      setBusy(null);
    }
  }

  const active = data?.recommendations.filter(r => !r.review) || [];
  const reviewed = data?.recommendations.filter(r => r.review) || [];

  if (!data) {
    return error ? (
      <div role="alert" className="text-xs text-red-700">
        {error}
        <button type="button" onClick={() => setReload(n => n + 1)} className="ml-2 underline">{C.retry}</button>
      </div>
    ) : null;
  }
  if (!active.length && !reviewed.length) return null;

  return (
    <section aria-labelledby="impact-heading" className="-mx-6 border-t border-line-soft px-6 py-5">
      <h3 id="impact-heading" className="text-xs font-normal text-ink-faint">
        {active.length > 0
          ? `${active.length} ${active.length === 1 ? 'decision' : 'decisions'} to revisit`
          : C.title}
      </h3>
      <p className="mt-4 text-xs leading-relaxed text-ink-faint">{C.intro}</p>
      {error && <div role="alert" className="mt-3 text-xs text-red-700">{error}</div>}
      <div className="mt-1 divide-y divide-line-soft">
        {active.map(r => <article key={r.id} className="py-4 first:pt-0 last:pb-0">
          {r.targetFactId === factId ? (
            <p className="text-sm leading-5 text-ink">{capitalize(r.targetSubject)}</p>
          ) : (
            <button type="button" onClick={() => onOpenFact(r.targetFactId)} title={C.target}
              className="inline-flex items-center gap-1 text-left text-sm leading-5 text-ink underline-offset-4 transition hover:underline">
              {capitalize(r.targetSubject)}
              <RiArrowRightUpLine size={13} className="shrink-0 text-ink-faint" />
            </button>
          )}
          <p className="mt-3.5 text-xs text-ink-faint">{C.previous}</p>
          <blockquote className="mt-1.5 rounded-2xl rounded-tl-sm bg-fill-soft px-3.5 py-2.5 text-sm leading-relaxed text-ink">{r.assumptionQuote}</blockquote>
          <p className="mt-3.5 text-xs text-ink-faint">{C.newSignal}</p>
          <blockquote className="mt-1.5 rounded-2xl rounded-tl-sm bg-fill-soft px-3.5 py-2.5 text-sm leading-relaxed text-ink">{r.eventQuote}</blockquote>
          <p className="mt-3.5 text-xs text-ink-faint">{C.why}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{r.reason}</p>
          <details className="mt-3.5 text-xs">
            <summary className="cursor-pointer text-ink-faint transition hover:text-ink-secondary">{C.sources}</summary>
            <div className="mt-2.5 space-y-2.5">
              <p className="text-ink-faint">{C.connection}: {r.dependency}</p>
              <Evidence evidence={r.decisionEvidence} quote={r.assumptionQuote} />
              <Evidence evidence={r.eventEvidence} quote={r.eventQuote} />
            </div>
          </details>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" disabled={!!busy}
              onClick={() => submit({ id: r.id, review: 'reconsider' }, r.id)}
              className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:opacity-50">
              {busy === r.id ? C.saving : C.reconsider}
            </button>
            <button type="button" disabled={!!busy}
              onClick={() => submit({ id: r.id, review: 'not_related' }, r.id)}
              className="inline-flex min-h-10 items-center justify-center rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink-secondary transition duration-200 active:scale-[0.98] hover:border-line-strong hover:text-ink disabled:opacity-50">{C.unrelated}</button>
          </div>
        </article>)}
      </div>
      {reviewed.length > 0 && <details className="mt-4 text-xs text-ink-faint">
        <summary className="cursor-pointer transition hover:text-ink-secondary">{C.reviewed} · {reviewed.length}</summary>
        <ul className="mt-2.5 space-y-1.5">
          {reviewed.map(r => <li key={r.id}>{r.targetSubject} — {r.review === 'reconsider' ? C.marked : C.dismissed}</li>)}
        </ul>
      </details>}
      <p className="mt-4 text-xs leading-relaxed text-ink-faint">{C.advisory}</p>
    </section>
  );
}
