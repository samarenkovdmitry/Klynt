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
      className="share-backdrop-enter fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-black/40"
      onClick={onClose}
    >
      <div className="pointer-events-none flex min-h-full items-center justify-center px-4">
        <div className="pointer-events-auto relative my-auto w-full max-w-md">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-project-title"
          className="w-full animate-[menu-pop_.2s_cubic-bezier(.32,.72,0,1)] overflow-hidden rounded-[28px] bg-white shadow-float"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-start justify-between gap-3 px-7 pt-6">
          <h2 id="new-project-title" className="text-xl font-semibold text-ink">{t('newProject.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('auth.close')}
            className="icon-btn -mr-2 -mt-1.5"
          >
            <RiCloseLine size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="mt-4">
          <label htmlFor="new-project-name" className="sr-only">{t('newProject.name')}</label>
          <input
            id="new-project-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder={t('newProject.namePlaceholder')}
            className="w-full border-b border-line-soft bg-transparent px-7 py-4 text-[15px] text-ink outline-none transition placeholder:text-ink-faint"
          />
          <label htmlFor="new-project-description" className="sr-only">{t('newProject.description')}</label>
          <textarea
            id="new-project-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={`${t('newProject.descPlaceholder')} ${t('newProject.optional')}`}
            rows={3}
            className="w-full resize-none bg-transparent px-7 py-4 text-[15px] text-ink outline-none transition placeholder:text-ink-faint"
          />
          {error && <p role="alert" className="px-7 pt-3 text-sm text-red-600">{error}</p>}
          <div className="mt-2 flex items-center justify-between gap-4 px-7 pb-6">
            <p className="text-xs leading-snug text-ink-faint">
              {t('newProject.sub')}
            </p>
            <button
              type="submit"
              disabled={creating}
              className="flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating && <RiLoader4Line size={14} className="animate-spin" aria-hidden="true" />}
              {creating ? t('newProject.creating') : t('newProject.create')}
            </button>
          </div>
        </form>
        </div>
        </div>
      </div>
    </div>
  );
}
