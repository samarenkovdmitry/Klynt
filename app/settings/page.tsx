'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import TopNavigation from '@/components/TopNavigation';
import AppFooter from '@/components/AppFooter';
import ConfirmDialog from '@/components/ConfirmDialog';
import Avatar from '@/components/Avatar';
import { RiArrowDownSLine, RiArrowRightSLine } from '@remixicon/react';
import { t } from '@/lib/i18n';
import { toast } from '@/components/Toaster';

interface Project {
  id: string;
  name: string;
  description: string | null;
  unresolved_count?: number;
}

interface Member {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  external_source: string;
}

interface TeamMember {
  email: string;
  role: string;
}

interface PendingInvite {
  id: string;
  email: string;
  created_at: string;
}

interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
}

export default function SettingsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSent, setInviteSent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState('https://klynt.one');
  const [saving, setSaving] = useState(false);
  const [person, setPerson] = useState({ name: '', email: '', role: 'pm' });
  const [savingProject, setSavingProject] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [keyName, setKeyName] = useState('');
  const [creatingKey, setCreatingKey] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const [editProject, setEditProject] = useState({ name: '', description: '' });
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const router = useRouter();

  const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  // Role strings come from sources too (pm, designer, client) — fall back to
  // the raw value when there's no translation key.
  const roleLabel = (role: string) => {
    const label = t(`settings.role.${role}`);
    return label === `settings.role.${role}` ? capitalize(role) : label;
  };

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email || null);
    });
  }, []);

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setPasswordMsg({ ok: false, text: t('auth.passwordTooShort') });
      return;
    }
    setPasswordSaving(true);
    setPasswordMsg(null);
    const { error } = await createClient().auth.updateUser({ password: newPassword });
    setPasswordMsg(error
      ? { ok: false, text: t('settings.passwordSaveFailed') }
      : { ok: true, text: t('settings.passwordSaved') });
    if (!error) setNewPassword('');
    setPasswordSaving(false);
  };

  useEffect(() => {
    setOrigin(window.location.origin);
    const queryProjectId = new URLSearchParams(window.location.search).get('projectId');
    fetch('/api/projects')
      .then(res => res.json())
      .then(data => {
        const list: Project[] = data.projects || [];
        setProjects(list);
        const initial = queryProjectId && list.find(p => p.id === queryProjectId)
          ? queryProjectId
          : list[0]?.id || null;
        setSelectedProjectId(initial);
      });
  }, []);

  const handleProjectChange = (projectId: string) => {
    setSelectedProjectId(projectId);
    router.replace(`/settings?projectId=${projectId}`, { scroll: false });
  };

  useEffect(() => {
    const project = projects.find(p => p.id === selectedProjectId);
    if (project) {
      setEditProject({ name: project.name, description: project.description || '' });
    }
  }, [selectedProjectId, projects]);

  useEffect(() => {
    if (!selectedProjectId) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/projects/${selectedProjectId}/members`).then(res => res.json()),
      fetch(`/api/projects/${selectedProjectId}/invite`).then(res => res.json()),
      fetch(`/api/projects/${selectedProjectId}/keys`).then(res => res.json()),
    ])
      .then(([membersData, invitesData, keysData]) => {
        setMembers(membersData.members || []);
        setTeam(membersData.team || []);
        setInvites(invitesData.invites || []);
        setApiKeys(keysData.keys || []);
        setNewKey(null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedProjectId]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !inviteEmail.trim()) return;
    setSaving(true);
    setInviteError(null);
    setInviteSent(false);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.invite) {
        setInvites(prev => [data.invite, ...prev]);
        setInviteEmail('');
        setInviteSent(true);
      } else {
        setInviteError(data.error || t('settings.inviteFailed'));
      }
    } finally {
      setSaving(false);
    }
  };

  const [removeTarget, setRemoveTarget] = useState<{ email: string; kind: 'member' | 'invite' } | null>(null);
  const [removing, setRemoving] = useState(false);

  const handleRemoveTeammate = async () => {
    if (!selectedProjectId || !removeTarget) return;
    setRemoving(true);
    const email = removeTarget.email;
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/invite?email=${encodeURIComponent(email)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setTeam(prev => prev.filter(tm => tm.email !== email));
      setInvites(prev => prev.filter(i => i.email !== email));
      setRemoveTarget(null);
    } catch {
      toast(t('settings.removeFailed'));
    } finally {
      setRemoving(false);
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    setCreatingKey(true);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: keyName.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.key) {
        setNewKey(data.key);
        setCopiedKey(false);
        setApiKeys(prev => [{ ...data.record, last_used_at: null }, ...prev]);
        setKeyName('');
      }
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/projects/${selectedProjectId}/keys?keyId=${keyId}`, { method: 'DELETE' });
    if (res.ok) setApiKeys(prev => prev.filter(k => k.id !== keyId));
  };

  const handleCopyKey = async () => {
    if (!newKey) return;
    try {
      await navigator.clipboard.writeText(newKey);
      setCopiedKey(true);
    } catch { /* clipboard may be unavailable in insecure contexts */ }
  };

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(person),
      });
      if (res.ok) {
        const data = await res.json();
        setMembers(prev => [data.member, ...prev]);
        setPerson({ name: '', email: '', role: 'viewer' });
      }
    } catch { /* keep silent — directory is secondary */ }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !editProject.name.trim()) return;
    setSavingProject(true);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editProject.name, description: editProject.description }),
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(prev => prev.map(p => p.id === selectedProjectId ? { ...p, name: data.project.name, description: data.project.description } : p));
      }
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!selectedProjectId) return;
    const project = projects.find(p => p.id === selectedProjectId);
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}`, { method: 'DELETE' });
      if (res.ok) {
        const deletedId = selectedProjectId;
        setConfirmDelete(false);
        toast(t('settings.projectDeleted', { name: project?.name || '' }), {
          label: t('settings.undo'),
          onClick: () => restoreProject(deletedId),
        });
        setProjects(prev => {
          const next = prev.filter(p => p.id !== selectedProjectId);
          setSelectedProjectId(next[0]?.id || null);
          return next;
        });
      }
    } finally {
      setDeleting(false);
    }
  };

  const restoreProject = async (projectId: string) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restore: true }),
    });
    if (res.ok) {
      const { project } = await res.json();
      setProjects(prev => [...prev, project]);
      setSelectedProjectId(project.id);
      router.replace(`/settings?projectId=${project.id}`, { scroll: false });
    }
  };

  const currentProject = projects.find(p => p.id === selectedProjectId);
  const projectDirty = !!currentProject && (
    editProject.name !== currentProject.name ||
    editProject.description !== (currentProject.description || '')
  );

  return (
    <div className="tasa-root flex min-h-screen flex-col bg-app-bg" style={{ fontFamily: "'TASA Explorer', var(--font-switzer), sans-serif", letterSpacing: '-0.01em' }}>
      <TopNavigation
        projects={projects}
        selectedProjectId={selectedProjectId}
        activeItem="settings"
        onProjectChange={handleProjectChange}
        loading={loading}
      />

      <main className="mx-auto w-full max-w-3xl flex-1 px-3 py-6 sm:px-8 sm:py-8">
        <h1 className="text-2xl font-semibold text-ink">{t('nav.projectSettings')}</h1>
        <p className="mt-1 text-sm text-ink-muted">{t('settings.subtitle')}</p>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="text-xs font-normal text-ink-faint">{t('settings.project')}</h2>
          </div>
          {projects.length > 0 ? (
            <div className="rounded-card border border-line-soft bg-white p-5">
              <form onSubmit={handleSaveProject} className="space-y-4">
                <div>
                  <label htmlFor="project-name" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
                    {t('settings.projectName')}
                  </label>
                  <input
                    id="project-name"
                    type="text"
                    value={editProject.name}
                    onChange={(e) => setEditProject({ ...editProject, name: e.target.value })}
                    className="w-full rounded-xl border border-transparent bg-fill-soft px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="project-description" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
                    {t('settings.description')} <span className="font-normal text-ink-faint">{t('newProject.optional')}</span>
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <textarea
                      id="project-description"
                      rows={3}
                      value={editProject.description}
                      onChange={(e) => setEditProject({ ...editProject, description: e.target.value })}
                      className="w-full resize-none rounded-xl border border-transparent bg-fill-soft px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white sm:hidden"
                    />
                    <input
                      type="text"
                      aria-label={`${t('settings.description')} ${t('newProject.optional')}`}
                      value={editProject.description}
                      onChange={(e) => setEditProject({ ...editProject, description: e.target.value })}
                      className="hidden flex-1 rounded-xl border border-transparent bg-fill-soft px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white sm:block"
                    />
                    <button
                      type="submit"
                      disabled={savingProject || !projectDirty}
                      className={`self-end inline-flex min-h-10 items-center justify-center rounded-full px-4 py-2 text-sm font-medium transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed sm:self-auto ${
                        projectDirty
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                          : 'bg-fill text-ink-faint'
                      }`}
                    >
                      {savingProject ? t('settings.saving') : t('settings.save')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">{t('settings.noProjects')}</p>
          )}
        </section>

        {selectedProjectId && (
          <section className="mt-10">
            <Link href={`/integrations?projectId=${selectedProjectId}`}
              className="flex min-h-14 items-center justify-between gap-4 rounded-card border border-line-soft bg-white p-5 text-sm font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              {t('settings.sources')}
              <RiArrowRightSLine size={18} aria-hidden="true" />
            </Link>
          </section>
        )}

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-xs font-normal text-ink-faint">{t('settings.people')}</h2>
          </div>
          {loading ? (
            <p className="text-sm text-ink-muted">{t('settings.loading')}</p>
          ) : (
            <div className="rounded-card border border-line-soft bg-white p-5 space-y-4">
              <div className="space-y-2">
                {team.map((tm) => (
                  <div key={tm.email} className="flex items-center gap-3 py-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full">
                      <Avatar name={null} email={tm.email} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-ink">{tm.email}</p>
                      <p className="text-xs text-ink-muted">{roleLabel(tm.role)}</p>
                    </div>
                    {tm.role !== 'owner' && (
                      <button
                        onClick={() => setRemoveTarget({ email: tm.email, kind: 'member' })}
                        className="text-xs font-medium text-ink-muted transition hover:text-red-600"
                      >
                        {t('settings.remove')}
                      </button>
                    )}
                  </div>
                ))}
                {invites.map((i) => (
                  <div key={i.id} className="flex items-center gap-3 py-2 opacity-70">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full">
                      <Avatar name={null} email={i.email} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-ink">{i.email}</p>
                      <p className="text-xs text-ink-muted">{t('settings.inviteSent')}</p>
                    </div>
                    <button
                      onClick={() => setRemoveTarget({ email: i.email, kind: 'invite' })}
                      className="text-xs font-medium text-ink-muted transition hover:text-red-600"
                    >
                      {t('settings.revoke')}
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleInvite} className="border-t border-line-soft pt-4">
                <p className="mb-3 text-sm font-medium text-ink">{t('settings.inviteByEmail')}</p>
                <div className="flex gap-3">
                  <input
                    type="email"
                    placeholder="teammate@company.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="flex-1 rounded-xl border border-transparent bg-fill-soft px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white"
                    required
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? t('settings.sending') : t('settings.invite')}
                  </button>
                </div>
                {inviteError && <p className="mt-2 text-xs text-red-600">{inviteError}</p>}
                {inviteSent && <p className="mt-2 text-xs text-emerald-700">{t('settings.inviteSentMsg')}</p>}
              </form>

              <div className="border-t border-line-soft pt-4">
                <p className="text-xs font-normal text-ink-faint">{t('settings.peopleDirectory')}</p>
                <p className="mt-1 mb-3 text-xs text-ink-muted">{t('settings.peopleHint')}</p>
                <div className="divide-y divide-line-soft">
                  {members.length > 0 && (
                    members.map((m) => (
                      <div
                        key={m.id}
                        className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,0.8fr)] items-center gap-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                            <Avatar name={m.name} email={m.email} className="text-[10px]" />
                          </div>
                          <p className="truncate text-sm font-medium text-ink">{m.name || t('settings.unknown')}</p>
                        </div>
                        <p className="truncate text-xs text-ink-faint">{m.email || capitalize(m.external_source)}</p>
                        <p className="truncate text-xs text-ink-faint">{roleLabel(m.role)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={handleAddPerson}>
                <p className="mb-3 text-sm font-medium text-ink">{t('settings.addPerson')}</p>
                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_minmax(140px,auto)_auto]">
                  <input
                    type="text"
                    placeholder={t('settings.name')}
                    value={person.name}
                    onChange={(e) => setPerson({ ...person, name: e.target.value })}
                    className="rounded-xl border border-transparent bg-fill-soft px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white"
                    required
                  />
                  <input
                    type="email"
                    placeholder={t('auth.email')}
                    value={person.email}
                    onChange={(e) => setPerson({ ...person, email: e.target.value })}
                    className="rounded-xl border border-transparent bg-fill-soft px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white"
                    required
                  />
                  <div className="relative">
                    <select
                      value={person.role}
                      onChange={(e) => setPerson({ ...person, role: e.target.value })}
                      className="w-full appearance-none rounded-xl border border-transparent bg-fill-soft pl-4 pr-9 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white"
                    >
                      <option value="pm">{t('settings.role.pm')}</option>
                      <option value="designer">{t('settings.role.designer')}</option>
                      <option value="client">{t('settings.role.client')}</option>
                      <option value="other">{t('settings.role.other')}</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-ink-muted">
                      <RiArrowDownSLine size={16} />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex min-h-10 items-center justify-center rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink-secondary transition duration-200 active:scale-[0.98] hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t('settings.add')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-xs font-normal text-ink-faint">{t('settings.apiAccess')}</h2>
          </div>
          <div className="rounded-card border border-line-soft bg-white p-5">
            <p className="text-xs text-ink-muted">{t('settings.apiAccessHint')}</p>

            {newKey && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-medium text-amber-800">{t('settings.keyCreatedOnce')}</p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 select-all break-all rounded bg-white px-3 py-2 font-mono text-xs text-ink">{newKey}</code>
                  <button
                    onClick={handleCopyKey}
                    className="shrink-0 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)]"
                  >
                    {copiedKey ? t('settings.copied') : t('settings.copy')}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-3 divide-y divide-line-soft">
              {apiKeys.map((k) => (
                <div key={k.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{k.name}</p>
                    <p className="font-mono text-xs text-ink-faint">
                      {k.key_prefix}… · {new Date(k.created_at).toLocaleDateString()}
                      {' · '}{t('settings.lastUsed')}: {k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : t('settings.never')}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRevokeKey(k.id)}
                    className="shrink-0 text-xs font-medium text-ink-muted transition hover:text-red-600"
                  >
                    {t('settings.revoke')}
                  </button>
                </div>
              ))}
              {apiKeys.length === 0 && !newKey && (
                <p className="py-2.5 text-sm text-ink-muted">{t('settings.noKeys')}</p>
              )}
            </div>

            <form onSubmit={handleCreateKey} className="mt-3 flex gap-3 border-t border-line-soft pt-4">
              <input
                type="text"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder={t('settings.apiKeyPlaceholder')}
                aria-label={t('settings.apiKeyName')}
                className="flex-1 rounded-xl border border-transparent bg-fill-soft px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white"
              />
              <button
                type="submit"
                disabled={creatingKey}
                className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingKey ? t('settings.creating') : t('settings.createKey')}
              </button>
            </form>

            <div className="mt-4 border-t border-line-soft pt-4">
              <p className="text-xs font-medium text-ink">{t('settings.apiUsage')}</p>
              <pre className="mt-2 overflow-x-auto rounded-xl bg-fill-soft px-3 py-2 font-mono text-[11px] leading-relaxed text-ink-secondary">curl -H "Authorization: Bearer klynt_…" \
  {origin}/api/v1/decisions</pre>
              <pre className="mt-2 overflow-x-auto rounded-xl bg-fill-soft px-3 py-2 font-mono text-[11px] leading-relaxed text-ink-secondary">claude mcp add klynt --transport http \
  {origin}/api/mcp \
  --header "Authorization: Bearer klynt_…"</pre>
            </div>
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-xs font-normal text-ink-faint">{t('settings.account')}</h2>
          </div>
          <div className="rounded-card border border-line-soft bg-white p-5">
            {userEmail && <p className="text-sm text-ink">{userEmail}</p>}
            <form onSubmit={handleSetPassword} className="mt-3 flex items-end gap-3">
              <div className="flex-1">
                <label htmlFor="new-password" className="mb-1.5 block text-[13px] font-medium text-ink-muted">{t('settings.setPassword')}</label>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('settings.newPassword')}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-transparent bg-fill-soft px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-line focus:bg-white"
                />
                {passwordMsg && (
                  <p role="alert" className={`mt-1.5 text-xs ${passwordMsg.ok ? 'text-emerald-600' : 'text-red-600'}`}>
                    {passwordMsg.text}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={passwordSaving || !newPassword}
                className={`inline-flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-medium transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed ${
                  newPassword
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                    : 'bg-fill text-ink-faint'
                }`}
              >
                {passwordSaving ? t('settings.saving') : t('settings.save')}
              </button>
            </form>
            <p className="mt-2 text-xs text-ink-muted">{t('settings.passwordHint')}</p>
          </div>
        </section>

        <section className="mt-10">
          <button
            onClick={() => setConfirmDelete(true)}
            className="text-sm font-medium text-red-600 hover:text-red-700"
          >
            {t('settings.deleteProject')}
          </button>
          <p className="mt-1 text-sm text-ink-muted">{t('settings.deleteWarning')}</p>
        </section>

        <section className="mt-10 sm:hidden">
          <div className="mb-4">
            <h2 className="text-xs font-normal text-ink-faint">{t('settings.legal')}</h2>
          </div>
          <div className="rounded-card border border-line-soft bg-white p-5">
            <div className="flex flex-col">
              <Link href="/terms" className="flex items-center justify-between py-2.5 text-sm text-ink-secondary transition-colors hover:text-ink">{t('landing.terms')}<RiArrowRightSLine size={16} className="text-ink-ghost" /></Link>
              <Link href="/privacy" className="flex items-center justify-between border-t border-line-soft py-2.5 text-sm text-ink-secondary transition-colors hover:text-ink">{t('landing.privacy')}<RiArrowRightSLine size={16} className="text-ink-ghost" /></Link>
              <Link href="/security" className="flex items-center justify-between border-t border-line-soft py-2.5 text-sm text-ink-secondary transition-colors hover:text-ink">{t('landing.security')}<RiArrowRightSLine size={16} className="text-ink-ghost" /></Link>
              <a href="mailto:hello@klynt.one" className="flex items-center justify-between border-t border-line-soft py-2.5 text-sm text-ink-secondary transition-colors hover:text-ink">hello@klynt.one<RiArrowRightSLine size={16} className="text-ink-ghost" /></a>
            </div>
          </div>
        </section>
      </main>
      <AppFooter center />

      {confirmDelete && (
        <ConfirmDialog
          title={t('settings.deleteProject')}
          body={t('settings.deleteConfirm', { name: currentProject?.name || '' })}
          confirmLabel={t('settings.delete')}
          busy={deleting}
          busyLabel={t('settings.deleting')}
          onConfirm={handleDeleteProject}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      {removeTarget && (
        <ConfirmDialog
          title={removeTarget.kind === 'invite' ? t('settings.revokeInvite') : t('settings.removeTeammate')}
          body={removeTarget.kind === 'invite'
            ? t('settings.revokeInviteConfirm', { email: removeTarget.email })
            : t('settings.removeTeammateConfirm', { email: removeTarget.email })}
          confirmLabel={removeTarget.kind === 'invite' ? t('settings.revoke') : t('settings.remove')}
          busy={removing}
          onConfirm={handleRemoveTeammate}
          onCancel={() => setRemoveTarget(null)}
        />
      )}
    </div>
  );
}
