import { supabase, Project, RawEvent, CandidateEvent, ProjectFact, FactHistory, Conflict } from './supabase';
import { slugify } from '@/lib/slug';

// Project operations
export async function createProject(name: string, description?: string, ownerId?: string): Promise<Project> {
  const base = slugify(name);

  let slug = base;
  for (let i = 2; i <= 20; i++) {
    const { data: existing } = await supabase
      .from('projects')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    if (!existing) break;
    slug = `${base}-${i}`;
  }

  let { data, error } = await supabase
    .from('projects')
    .insert({ name, description, owner_id: ownerId, slug })
    .select()
    .single();

  // slug column not migrated yet — insert without it
  if (error && /slug/i.test(error.message || '')) {
    const retry = await supabase
      .from('projects')
      .insert({ name, description, owner_id: ownerId })
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) throw error;
  return data;
}

async function listMemberProjectIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('project_users')
    .select('project_id')
    .eq('user_id', userId);

  if (error) return [];
  return (data || []).map((r: { project_id: string }) => r.project_id);
}

// userId = app user who can access the project: owner or invited member.
export async function getProject(projectId: string, userId?: string): Promise<Project | null> {
  const { data, error } = await supabase
    .from('projects')
    .select()
    .eq('id', projectId)
    .is('deleted_at', null)
    .single();

  if (error || !data) return null;
  if (!userId) return data;
  if (data.owner_id === userId) return data;

  const { data: membership } = await supabase
    .from('project_users')
    .select('id')
    .eq('project_id', projectId)
    .eq('user_id', userId)
    .maybeSingle();

  return membership ? data : null;
}

export async function listProjects(userId?: string): Promise<Project[]> {
  if (!userId) {
    const { data, error } = await supabase
      .from('projects')
      .select()
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  const memberIds = await listMemberProjectIds(userId);
  let query = supabase
    .from('projects')
    .select()
    .is('deleted_at', null)
    .order('created_at', { ascending: false });
  query = memberIds.length > 0
    ? query.or(`owner_id.eq.${userId},id.in.(${memberIds.join(',')})`)
    : query.eq('owner_id', userId);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// Owned + invited-membership project ids (name kept for existing callers).
export async function listOwnedProjectIds(userId: string): Promise<string[]> {
  const memberIds = await listMemberProjectIds(userId);

  const { data, error } = await supabase
    .from('projects')
    .select('id')
    .eq('owner_id', userId)
    .is('deleted_at', null);

  if (error) throw error;
  const owned = (data || []).map((p: { id: string }) => p.id);
  return [...new Set([...owned, ...memberIds])];
}

// Raw Event operations
export async function createRawEvent(event: Omit<RawEvent, 'id' | 'created_at'>): Promise<RawEvent> {
  const { data, error } = await supabase
    .from('raw_events')
    .insert(event)
    .select()
    .single();

  if (error) {
    // Webhook redelivery or poll/webhook overlap: the unique constraint on
    // (project_id, source, source_event_id) makes the insert idempotent —
    // return the row that is already stored.
    if (error.code === '23505') {
      const existing = await getRawEvent(event.project_id, event.source, event.source_event_id);
      if (existing) return existing;
    }
    throw error;
  }
  return data;
}

export async function getRawEvent(projectId: string, source: string, sourceEventId: string): Promise<RawEvent | null> {
  const { data, error } = await supabase
    .from('raw_events')
    .select()
    .eq('project_id', projectId)
    .eq('source', source)
    .eq('source_event_id', sourceEventId)
    .single();

  if (error) return null;
  return data;
}

export async function getUnprocessedEvents(projectId: string, limit = 50): Promise<RawEvent[]> {
  const { data, error } = await supabase
    .from('raw_events')
    .select()
    .eq('project_id', projectId)
    .is('processed_at', null)
    .order('timestamp', { ascending: true })
    .limit(limit);

  console.log('getUnprocessedEvents query:', { projectId, data: data?.length, error });

  if (error) throw error;
  return data || [];
}

export async function markEventProcessed(eventId: string): Promise<void> {
  const { error } = await supabase
    .from('raw_events')
    .update({ processed_at: new Date().toISOString() })
    .eq('id', eventId);

  if (error) throw error;
}

// Candidate Event operations
export async function createCandidateEvent(event: Omit<CandidateEvent, 'id' | 'created_at' | 'updated_at'>): Promise<CandidateEvent> {
  const { data, error } = await supabase
    .from('candidate_events')
    .insert(event)
    .select()
    .single();

  if (error) {
    // Unique violation on (project_id, raw_event_id): a retry or concurrent
    // run already created the candidate — return it instead of duplicating.
    if (error.code === '23505' && event.raw_event_id) {
      const { data: existing } = await supabase
        .from('candidate_events')
        .select()
        .eq('project_id', event.project_id)
        .eq('raw_event_id', event.raw_event_id)
        .single();
      // Flag the row so callers can tell a fresh insert from a retry — the
      // Slack card for a pending candidate must fire once, not per attempt.
      if (existing) return Object.assign(existing, { __deduped: true });
    }
    throw error;
  }
  return data;
}

export async function getCandidateEvent(eventId: string): Promise<CandidateEvent | null> {
  const { data, error } = await supabase
    .from('candidate_events')
    .select()
    .eq('id', eventId)
    .single();

  if (error) return null;
  return data;
}

// *_user_id columns are FKs into auth.users — external actors (Slack users)
// have no account id. Write the FK only for real user uuids and carry the
// external identity in the *_label columns instead.
export function asUserId(id?: string | null): string | null {
  return id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
}

export async function updateCandidateEventStatus(
  eventId: string,
  status: CandidateEvent['status'],
  confirmedBy?: { id: string; label?: string }
): Promise<void> {
  const updateData: any = { status };
  if (status === 'confirmed') {
    updateData.confirmed_at = new Date().toISOString();
  }
  // Attribution is useful for both answers: who confirmed the reading and
  // who rejected it as a misinterpretation.
  if ((status === 'confirmed' || status === 'rejected' || status === 'dismissed') && confirmedBy) {
    updateData.confirmed_by_user_id = asUserId(confirmedBy.id);
    updateData.confirmed_by_label = confirmedBy.label;
  }

  const { error } = await supabase
    .from('candidate_events')
    .update(updateData)
    .eq('id', eventId);

  if (error) throw error;
}

export async function getPendingCandidateEvents(projectId: string): Promise<CandidateEvent[]> {
  const { data, error } = await supabase
    .from('candidate_events')
    .select()
    .eq('project_id', projectId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// Project Fact operations
export async function createProjectFact(fact: Omit<ProjectFact, 'id' | 'created_at' | 'updated_at'>): Promise<ProjectFact> {
  const { data, error } = await supabase
    .from('project_facts')
    .insert(fact)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateProjectFact(
  factId: string,
  updates: Partial<Omit<ProjectFact, 'id' | 'project_id' | 'created_at'>>
): Promise<ProjectFact> {
  const { data, error } = await supabase
    .from('project_facts')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', factId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getProjectFact(projectId: string, subject: string, subjectType: string): Promise<ProjectFact | null> {
  const { data, error } = await supabase
    .from('project_facts')
    .select()
    .eq('project_id', projectId)
    .ilike('subject', subject.replace(/[%_]/g, ''))
    .eq('subject_type', subjectType)
    .order('last_updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return null;
  return data;
}

// Entity resolution: one real-world thing may be named many ways in messages
// ("pricing" vs "tariffs block"). Matches cascade — exact → known aliases →
// token-set similarity (conservative; a wrong merge is worse than a duplicate).
const SUBJECT_STOPWORDS = new Set(['the', 'a', 'an', 'of', 'for', 'block', 'section', 'screen', 'page', 'component', 'part', 'area', 'thing', 'feature']);

function subjectTokens(subject: string): string[] {
  return subject.toLowerCase().replace(/[^a-z0-9а-яё\s]+/giu, ' ').split(/\s+/)
    .filter(t => t.length > 2 && !SUBJECT_STOPWORDS.has(t));
}

function tokenSimilarity(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const sb = new Set(b);
  const inter = a.filter(t => sb.has(t)).length;
  return inter / (a.length + b.length - inter);
}

// Jaccard similarity plus containment: "dark mode" ⊂ "dark mode toggle"
// (jaccard 0.67) is the same entity with a qualifier, not a new one.
// Single-token subjects stay strict — too ambiguous to merge on containment.
function subjectSimilarity(a: string[], b: string[]): number {
  const jaccard = tokenSimilarity(a, b);
  if (a.length >= 2 && b.length >= 2) {
    const sb = new Set(b);
    const inter = a.filter(t => sb.has(t)).length;
    if (inter === Math.min(a.length, b.length)) return Math.max(jaccard, 0.75);
  }
  return jaccard;
}

// Do two subject spellings refer to the same entity? Shared by entity
// resolution and impact-signal matching so drift is handled identically.
export function subjectsMatch(a: string, b: string): boolean {
  if ((a || '').toLowerCase().trim() === (b || '').toLowerCase().trim()) return true;
  return subjectSimilarity(subjectTokens(a), subjectTokens(b)) >= 0.75;
}

export async function findFactForSubject(
  projectId: string,
  subject: string,
  subjectType: string,
  preloadedFacts?: ProjectFact[],
): Promise<ProjectFact | null> {
  // A caller that already holds the project's facts (the event loop does)
  // skips the per-event full scan.
  const byUpdatedDesc = (a: ProjectFact, b: ProjectFact) =>
    new Date(b.last_updated_at || 0).getTime() - new Date(a.last_updated_at || 0).getTime();
  const exact = preloadedFacts
    ? preloadedFacts
        .filter(f => f.subject_type === subjectType &&
          f.subject.toLowerCase().trim() === subject.toLowerCase().trim())
        .sort(byUpdatedDesc)[0] || null
    : await getProjectFact(projectId, subject, subjectType);
  if (exact) return exact;

  // 2. Alias lookup — an entity already maps this variant to a canonical name
  const { data: aliasHits } = await supabase
    .from('entities')
    .select('canonical_name')
    .eq('project_id', projectId)
    .contains('aliases', [subject.toLowerCase().trim()]);
  for (const hit of aliasHits || []) {
    const aliased = preloadedFacts
      ? preloadedFacts
          .filter(f => f.subject_type === subjectType &&
            f.subject.toLowerCase().trim() === hit.canonical_name.toLowerCase().trim())
          .sort(byUpdatedDesc)[0]
      : await getProjectFact(projectId, hit.canonical_name, subjectType);
    if (aliased) return aliased;
  }

  // 3. Token-set similarity over all facts — catches "pricing block" vs
  // "pricing widget". High threshold: we accept duplicates over wrong merges.
  const facts = preloadedFacts ?? await listProjectFacts(projectId);
  const target = subjectTokens(subject);
  let best: { fact: ProjectFact | null; score: number } = { fact: null, score: 0 };
  for (const f of facts) {
    if (f.subject_type !== subjectType) continue;
    const score = subjectSimilarity(target, subjectTokens(f.subject));
    if (score > best.score) best = { fact: f, score };
  }
  return best.score >= 0.75 ? best.fact : null;
}

// Remember a name variant for an entity so the next event resolves faster.
export async function recordEntityAlias(projectId: string, canonicalName: string, alias: string): Promise<void> {
  const canon = canonicalName.toLowerCase().trim();
  const variant = alias.toLowerCase().trim();
  if (!variant || variant === canon) return;
  // Aliases come from LLM interpretations of arbitrary message text — bound
  // what a crafted message can persist. Real entity names are short.
  if (variant.length > 60 || !/[\p{L}\p{N}]/u.test(variant)) return;

  const { data: existing } = await supabase
    .from('entities')
    .select('id, aliases')
    .eq('project_id', projectId)
    .eq('canonical_name', canonicalName)
    .maybeSingle();

  if (existing) {
    if (!(existing.aliases || []).includes(variant)) {
      await supabase.from('entities')
        .update({ aliases: [...(existing.aliases || []), variant], updated_at: new Date().toISOString() })
        .eq('id', existing.id);
    }
  } else {
    await supabase.from('entities').insert({
      project_id: projectId,
      name: canonicalName,
      type: 'concept',
      canonical_name: canonicalName,
      aliases: [variant],
      related_entities: [],
    });
  }
}

export async function listProjectFacts(projectId: string): Promise<ProjectFact[]> {
  const { data, error } = await supabase
    .from('project_facts')
    .select()
    .eq('project_id', projectId)
    .order('last_updated_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getCurrentProjectState(projectId: string) {
  const { data, error } = await supabase
    .from('current_project_state')
    .select()
    .eq('project_id', projectId);

  if (error) throw error;
  return data || [];
}

// Fact History operations
export async function createFactHistory(factHistory: Omit<FactHistory, 'id' | 'created_at'>): Promise<FactHistory> {
  const { data, error } = await supabase
    .from('fact_history')
    .insert(factHistory)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Conflict operations
export async function createConflict(conflict: Omit<Conflict, 'id' | 'created_at'>): Promise<Conflict> {
  const { data, error } = await supabase
    .from('conflicts')
    .insert(conflict)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getConflict(conflictId: string) {
  const { data, error } = await supabase
    .from('conflicts')
    .select()
    .eq('id', conflictId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getProjectConflicts(projectId: string): Promise<Conflict[]> {
  const { data, error } = await supabase
    .from('conflicts')
    .select()
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function resolveConflict(
  conflictId: string,
  resolution: Conflict['resolution'],
  resolvedBy: string
): Promise<void> {
  const { error } = await supabase
    .from('conflicts')
    .update({
      status: 'resolved',
      resolution,
      resolved_by: resolvedBy,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', conflictId);

  if (error) throw error;
}

// Integration operations
export async function createIntegration(integration: {
  project_id: string;
  source: string;
  access_token_encrypted: string;
  refresh_token_encrypted?: string;
  config?: Record<string, any>;
}) {
  const { data, error } = await supabase
    .from('integrations')
    .upsert(integration, { onConflict: 'project_id,source', ignoreDuplicates: false })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getIntegration(projectId: string, source: string) {
  const { data, error } = await supabase
    .from('integrations')
    .select()
    .eq('project_id', projectId)
    .eq('source', source)
    .single();

  if (error) return null;
  return data;
}

export async function getIntegrationsByFileKey(fileKey: string, source: string = 'figma') {
  const { data, error } = await supabase
    .from('integrations')
    .select()
    .filter('config->>file_key', 'eq', fileKey)
    .eq('source', source);

  if (error) {
    console.error('Error finding integrations by file key:', error);
    return [];
  }

  return data || [];
}

export async function getIntegrationsByLinearOrg(organizationId: string) {
  const { data, error } = await supabase
    .from('integrations')
    .select()
    .filter('config->>organization_id', 'eq', organizationId)
    .eq('source', 'linear');

  if (error) {
    console.error('Error finding Linear integrations by organization id:', error);
    return [];
  }

  return data || [];
}

export async function getIntegrationsByTeamId(teamId: string) {
  const { data, error } = await supabase
    .from('integrations')
    .select()
    .filter('config->>team_id', 'eq', teamId)
    .eq('source', 'slack');

  if (error) {
    console.error('Error finding Slack integrations by team id:', error);
    return [];
  }

  return data || [];
}

export async function updateIntegrationLastSync(integrationId: string): Promise<void> {
  const { error } = await supabase
    .from('integrations')
    .update({ last_sync_at: new Date().toISOString() })
    .eq('id', integrationId);

  if (error) throw error;
}
