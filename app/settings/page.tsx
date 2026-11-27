'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import TopNavigation from '@/components/TopNavigation';
import ProjectSettingsNav from '@/components/ProjectSettingsNav';
import Avatar from '@/components/Avatar';
import { RiArrowDownSLine } from '@remixicon/react';
import { t } from '@/lib/i18n';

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
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [person, setPerson] = useState({ name: '', email: '', role: 'pm' });
  const [newProject, setNewProject] = useState({ name: '', description: '' });
  const [editing, setEditing] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
    ])
      .then(([membersData, invitesData]) => {
        setMembers(membersData.members || []);
        setTeam(membersData.team || []);
        setInvites(invitesData.invites || []);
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

  const handleRemoveTeammate = async (email: string) => {
    if (!selectedProjectId) return;
    await fetch(`/api/projects/${selectedProjectId}/invite?email=${encodeURIComponent(email)}`, { method: 'DELETE' });
    setTeam(prev => prev.filter(tm => tm.email !== email));
    setInvites(prev => prev.filter(i => i.email !== email));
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

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.name.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProject),
      });
      if (res.ok) {
        const data = await res.json();
        const project = data.project;
        setProjects(prev => [project, ...prev]);
        setSelectedProjectId(project.id);
        setNewProject({ name: '', description: '' });
      }
    } finally {
      setCreating(false);
    }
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
        setEditing(false);
      }
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!selectedProjectId) return;
    const project = projects.find(p => p.id === selectedProjectId);
    if (!confirm(t('settings.deleteConfirm', { name: project?.name || '' }))) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}`, { method: 'DELETE' });
      if (res.ok) {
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

  return (
    <div className="flex min-h-screen flex-col bg-app-bg">
      <TopNavigation
        projects={projects}
        selectedProjectId={selectedProjectId}
        activeItem="settings"
        onProjectChange={handleProjectChange}
        loading={loading}
      />

      <main className="mx-auto w-full max-w-3xl flex-1 px-3 py-6 sm:px-8 sm:py-8">
        <h1 className="text-2xl font-semibold text-ink">{t('nav.projectSettings')}</h1>
        <ProjectSettingsNav projectId={selectedProjectId} active="general" />
        <p className="mt-1 text-sm text-ink-muted">{t('settings.subtitle')}</p>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('settings.project')}</h2>
          </div>
          {projects.length > 0 ? (
            <div className="rounded-2xl border border-line bg-white p-4 space-y-4">
              <div className="flex items-stretch justify-between gap-4">
                <div className="relative flex-1">
                  <select
                    value={selectedProjectId || ''}
                    onChange={(e) => handleProjectChange(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-line bg-field pl-4 pr-9 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-ink-muted">
                    <RiArrowDownSLine size={16} />
                  </div>
                </div>
                {!editing && (
                  <button
                    onClick={() => setEditing(true)}
                    className="rounded-lg bg-fill px-5 py-2.5 text-sm font-medium text-ink-secondary transition duration-200 active:scale-[0.98] hover:bg-fill disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t('settings.edit')}
                  </button>
                )}
              </div>

              {editing ? (
                <form onSubmit={handleSaveProject} className="space-y-3">
                  <input
                    type="text"
                    value={editProject.name}
                    onChange={(e) => setEditProject({ ...editProject, name: e.target.value })}
                    className="w-full rounded-lg border border-line bg-field px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
                    required
                  />
                  <input
                    type="text"
                    value={editProject.description}
                    onChange={(e) => setEditProject({ ...editProject, description: e.target.value })}
                    className="w-full rounded-lg border border-line bg-field px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
                    placeholder={t('settings.description')}
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingProject}
                      className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savingProject ? t('settings.saving') : t('settings.save')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const project = projects.find(p => p.id === selectedProjectId);
                        if (project) setEditProject({ name: project.name, description: project.description || '' });
                        setEditing(false);
                      }}
                      className="rounded-lg bg-fill px-5 py-2.5 text-sm font-medium text-ink-secondary transition duration-200 active:scale-[0.98] hover:bg-fill disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t('settings.cancel')}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-sm text-ink-muted">{editProject.description || t('settings.noDescription')}</p>
              )}

              <div className="border-t border-line-soft pt-4">
                <p className="mb-3 text-sm font-medium text-ink">{t('settings.createProject')}</p>
                <form onSubmit={handleCreateProject} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    type="text"
                    placeholder={t('settings.projectName')}
                    value={newProject.name}
                    onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                    className="rounded-lg border border-line bg-field px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
                    required
                  />
                  <input
                    type="text"
                    placeholder={t('settings.descriptionOptional')}
                    value={newProject.description}
                    onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                    className="rounded-lg border border-line bg-field px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={creating}
                    className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {creating ? t('settings.creating') : t('settings.create')}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">{t('settings.noProjects')}</p>
          )}
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('settings.people')}</h2>
          </div>
          {loading ? (
            <p className="text-sm text-ink-muted">{t('settings.loading')}</p>
          ) : (
            <div className="rounded-2xl border border-line bg-white p-4 space-y-4">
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
                        onClick={() => handleRemoveTeammate(tm.email)}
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
                      onClick={() => handleRemoveTeammate(i.email)}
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
                    className="flex-1 rounded-lg border border-line bg-field px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
                    required
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-fg)] transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? t('settings.sending') : t('settings.invite')}
                  </button>
                </div>
                {inviteError && <p className="mt-2 text-xs text-red-600">{inviteError}</p>}
                {inviteSent && <p className="mt-2 text-xs text-emerald-700">{t('settings.inviteSentMsg')}</p>}
              </form>

              <div className="border-t border-line-soft pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('settings.peopleDirectory')}</p>
                <p className="mt-1 mb-3 text-xs text-ink-muted">{t('settings.peopleHint')}</p>
                <div className="space-y-1">
                  {members.length === 0 ? (
                    <p className="text-sm text-ink-muted">{t('settings.noPeople')}</p>
                  ) : (
                    members.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 py-1.5"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full">
                          <Avatar name={m.name} email={m.email} className="text-[10px]" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-ink">{m.name || t('settings.unknown')}</p>
                          <p className="text-xs text-ink-faint">{m.email || capitalize(m.external_source)} · {roleLabel(m.role)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={handleAddPerson}>
                <p className="mb-3 text-sm font-medium text-ink">{t('settings.addPerson')}</p>
                <div className="grid gap-3 sm:grid-cols-4">
                  <input
                    type="text"
                    placeholder={t('settings.name')}
                    value={person.name}
                    onChange={(e) => setPerson({ ...person, name: e.target.value })}
                    className="rounded-lg border border-line bg-field px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
                    required
                  />
                  <input
                    type="email"
                    placeholder={t('auth.email')}
                    value={person.email}
                    onChange={(e) => setPerson({ ...person, email: e.target.value })}
                    className="rounded-lg border border-line bg-field px-4 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
                    required
                  />
                  <div className="relative">
                    <select
                      value={person.role}
                      onChange={(e) => setPerson({ ...person, role: e.target.value })}
                      className="w-full appearance-none rounded-lg border border-line bg-field pl-4 pr-9 py-2.5 text-sm text-ink transition placeholder:text-ink-faint outline-none focus:border-[var(--accent-link)] focus:shadow-[inset_0_0_0_1px_var(--accent-link)] focus:bg-white"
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
                    className="rounded-lg bg-fill px-5 py-2.5 text-sm font-medium text-ink-secondary transition duration-200 active:scale-[0.98] hover:bg-fill disabled:cursor-not-allowed disabled:opacity-50"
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
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('settings.account')}</h2>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4">
            {userEmail && <p className="text-sm text-ink">{userEmail}</p>}
            <form onSubmit={handleSetPassword} className="mt-3 flex items-start gap-2">
              <div className="flex-1">
                <label htmlFor="new-password" className="text-sm font-medium text-ink">{t('settings.setPassword')}</label>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('settings.newPassword')}
                  autoComplete="new-password"
                  className="mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ink-faint focus:outline-none"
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
                className="mt-6 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {passwordSaving ? t('settings.saving') : t('settings.save')}
              </button>
            </form>
            <p className="mt-2 text-xs text-ink-muted">{t('settings.passwordHint')}</p>
          </div>
        </section>

        <section className="mt-10">
          <button
            onClick={handleDeleteProject}
            disabled={deleting}
            className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
          >
            {deleting ? t('settings.deleting') : t('settings.deleteProject')}
          </button>
          <p className="mt-1 text-sm text-ink-muted">{t('settings.deleteWarning')}</p>
        </section>
      </main>
    </div>
  );
}
