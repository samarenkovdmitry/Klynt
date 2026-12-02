'use client';

import { useEffect } from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RiCloseLine, RiLoader4Line } from '@remixicon/react';
import { signalRouteStart } from '@/components/RouteProgress';
import { t } from '@/lib/i18n';

export default function NewProjectModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    if (!window.matchMedia('(pointer: coarse)').matches) {
      document.getElementById('new-project-name')?.focus();
    }
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('newProject.failed'));
      onClose();
      signalRouteStart();
      try { sessionStorage.setItem('klynt_new_project', '1'); } catch {}
      router.push(data.project.slug ? `/project/${data.project.slug}` : `/project?projectId=${data.project.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="share-backdrop-enter fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-black/30"
      onClick={onClose}
    >
      <div className="pointer-events-none flex min-h-full items-center justify-center px-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-project-title"
          className="pointer-events-auto my-auto w-full max-w-md rounded-card bg-white p-6 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-center justify-between">
          <h2 id="new-project-title" className="text-lg font-semibold text-ink">{t('newProject.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('auth.close')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-fill hover:text-ink-secondary"
          >
            <RiCloseLine size={20} />
          </button>
        </div>
        <p className="mt-2 pr-8 text-sm text-ink-muted">
          {t('newProject.sub')}
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="new-project-name" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
              {t('newProject.name')}
            </label>
            <input
              id="new-project-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder={t('newProject.namePlaceholder')}
              className="w-full rounded-lg border border-line bg-white px-4 py-3 text-[15px] text-ink transition placeholder:text-ink-faint outline-none focus:border-ink"
            />
          </div>
          <div>
            <label htmlFor="new-project-description" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
              {t('newProject.description')} <span className="font-normal text-ink-faint">{t('newProject.optional')}</span>
            </label>
            <textarea
              id="new-project-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('newProject.descPlaceholder')}
              rows={2}
              className="w-full resize-none rounded-lg border border-line bg-white px-4 py-3 text-[15px] text-ink transition placeholder:text-ink-faint outline-none focus:border-ink"
            />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={creating}
            className="!mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-3 text-[15px] font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {creating && <RiLoader4Line size={16} className="animate-spin" aria-hidden="true" />}
            {creating ? t('newProject.creating') : t('newProject.create')}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
