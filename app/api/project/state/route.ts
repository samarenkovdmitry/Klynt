import { NextRequest, NextResponse } from 'next/server';
import { listProjectFacts, getProjectConflicts, getProject } from '@/lib/db/queries';
import { getSessionUser, unauthorizedResponse } from '@/lib/api-auth';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

function getSince(period: string): string {
  const now = Date.now();
  const msPerHour = 60 * 60 * 1000;

  switch (period) {
    case '24h':
      return new Date(now - 24 * msPerHour).toISOString();
    case '7d':
      return new Date(now - 7 * 24 * msPerHour).toISOString();
    case '30d':
      return new Date(now - 30 * 24 * msPerHour).toISOString();
    case 'all':
      return '1970-01-01T00:00:00.000Z';
    default:
      return new Date(now - 24 * msPerHour).toISOString();
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const period = searchParams.get('period') || '24h';
  const projectId = searchParams.get('projectId') || process.env.DEFAULT_PROJECT_ID;

  if (!projectId) {
    return NextResponse.json({ error: 'No default project configured' }, { status: 500 });
  }

  try {
    const since = getSince(period);

    // Auth and project fetch run in parallel; membership check only for non-owners
    const [user, project] = await Promise.all([
      getSessionUser(),
      getProject(projectId),
    ]);
    if (!user) return unauthorizedResponse();
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    if (project.owner_id !== user.id) {
      const { data: membership } = await supabase
        .from('project_users')
        .select('id')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!membership) {
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }
    }

    // Preserve the previous read marker before recording this visit. Opening
    // a page is not proof that the updates were read, so only the visit
    // timestamp is updated here.
    let readState: { last_read_at?: string | null; last_visited_at?: string | null } | null = null;
    try {
      const { data } = await supabase
        .from('project_user_state')
        .select('last_read_at, last_visited_at')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .maybeSingle();
      readState = data;
      const { error: visitError } = await supabase
        .from('project_user_state')
        .upsert({
          project_id: projectId,
          user_id: user.id,
          last_visited_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, { onConflict: 'project_id,user_id' });
      if (visitError) console.warn('Could not update project visit state:', visitError.message);
    } catch (e) {
      console.warn('Project read state unavailable:', e);
    }

    // Phase 1: all independent queries in parallel
    const [
      { count: factsCount },
      { count: eventsCount },
      { count: conflictsCount },
      { count: integrationsCount },
      { count: pendingEventsCount },
      { count: deadLetteredCount },
      { data: integrations, error: integrationsError },
      facts,
      conflicts,
      { data: history, error: historyError },
      { data: rawEventsInPeriod, error: rawError },
      { data: allRawEvents, error: allRawError },
    ] = await Promise.all([
      supabase.from('project_facts').select('*', { count: 'exact', head: true }).eq('project_id', projectId),
      supabase.from('candidate_events').select('*', { count: 'exact', head: true }).eq('project_id', projectId),
      supabase.from('conflicts').select('*', { count: 'exact', head: true }).eq('project_id', projectId).eq('status', 'unresolved'),
      supabase.from('integrations').select('*', { count: 'exact', head: true }).eq('project_id', projectId).eq('status', 'active'),
      supabase.from('raw_events').select('*', { count: 'exact', head: true }).eq('project_id', projectId).is('processed_at', null),
      // Dead-lettered: marked processed after MAX attempts, never produced a candidate.
      supabase.from('raw_events').select('*', { count: 'exact', head: true })
        .eq('project_id', projectId)
        .not('processed_at', 'is', null)
        .filter('metadata->>processing_attempts', 'gte', '5'),
      supabase
        .from('integrations')
        .select('id, source, status, last_sync_at, config')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true }),
      listProjectFacts(projectId),
      getProjectConflicts(projectId),
      supabase
        .from('fact_history')
        .select()
        .eq('project_id', projectId)
        .order('decided_at', { ascending: true }),
      supabase
        .from('raw_events')
        .select('id, timestamp, source, author_id, content, metadata')
        .eq('project_id', projectId)
        .gte('timestamp', since)
        .order('timestamp', { ascending: false }),
      supabase
        .from('raw_events')
        .select('id, timestamp, source, author_id, content, metadata')
        .eq('project_id', projectId)
        .order('timestamp', { ascending: false })
        .limit(30),
    ]);

    if (integrationsError) throw integrationsError;
    if (historyError) throw historyError;
    if (rawError) throw rawError;
    if (allRawError) throw allRawError;

    // Phase 2: dependent queries in parallel
    const conflictSubjects = [...new Set((conflicts || []).map(c => c.subject).filter(Boolean))];
    const conflictEventIds = [...new Set((conflicts || []).map(c => c.new_event_id).filter(Boolean))];
    const candidateEventIds = [...new Set((history || []).map((h: any) => h.event_id).filter(Boolean))];
    const rawIds = (rawEventsInPeriod || []).map(r => r.id);
    const recentRawIds = (allRawEvents || []).map(r => r.id);
    const EMPTY_UUID = '00000000-0000-0000-0000-000000000000';

    const [
      { data: conflictingEvents, error: conflictingError },
      { data: referencedEvents, error: referencedError },
      { data: candidateLinks, error: candError },
      { data: periodCandidates, error: periodCandError },
      { data: recentCandidates, error: recentCandError },
      { data: pendingCandidates, error: pendingCandError },
    ] = await Promise.all([
      conflictSubjects.length > 0
        ? supabase
            .from('candidate_events')
            .select('*, raw:raw_events(source, author_id, content, timestamp, metadata)')
            .eq('project_id', projectId)
            .in('subject', conflictSubjects)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] as any[], error: null }),
      // Explicit references reach events whose subject drifted from the conflict's.
      conflictEventIds.length > 0
        ? supabase
            .from('candidate_events')
            .select('*, raw:raw_events(source, author_id, content, timestamp, metadata)')
            .in('id', conflictEventIds)
        : Promise.resolve({ data: [] as any[], error: null }),
      supabase
        .from('candidate_events')
        .select('id, raw_event_id')
        .in('id', candidateEventIds.length > 0 ? candidateEventIds : [EMPTY_UUID]),
      rawIds.length > 0
        ? supabase.from('candidate_events').select().in('raw_event_id', rawIds)
        : Promise.resolve({ data: [] as any[], error: null }),
      recentRawIds.length > 0
        ? supabase.from('candidate_events').select().in('raw_event_id', recentRawIds)
        : Promise.resolve({ data: [] as any[], error: null }),
      supabase
        .from('candidate_events')
        .select('*, raw:raw_events(source, author_id, content, timestamp, metadata)')
        .eq('project_id', projectId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
    ]);

    if (candError) throw candError;
    if (conflictingError) throw conflictingError;
    if (referencedError) throw referencedError;
    if (periodCandError) throw periodCandError;
    if (recentCandError) throw recentCandError;
    if (pendingCandError) throw pendingCandError;

    const allConflictEvents = [...(conflictingEvents || []), ...(referencedEvents || [])]
      .filter((e, i, arr) => arr.findIndex(x => x.id === e.id) === i);

    // Subjects are LLM-generated and drift in casing between events — match
    // normalized, and prefer the explicit previous_fact_id link where present.
    const normSubject = (s: string) => (s || '').toLowerCase().trim();
    const latestEventBySubject = new Map<string, any>();
    for (const ev of allConflictEvents) {
      const key = normSubject(ev.subject);
      if (['change', 'decision', 'approval'].includes(ev.event_type) && key && !latestEventBySubject.has(key)) {
        latestEventBySubject.set(key, ev);
      }
    }

    const factById = new Map((facts || []).map(f => [f.id, f]));
    const factBySubject = new Map((facts || []).map(f => [normSubject(f.subject), f]));
    const conflictEventById = new Map(allConflictEvents.map(e => [e.id, e]));

    const channelNameById = new Map<string, string>();
    for (const integration of (integrations || [])) {
      const ids: string[] = integration.config?.channel_ids || [];
      const names: string[] = integration.config?.channel_names || [];
      ids.forEach((id, i) => { if (names[i]) channelNameById.set(id, names[i]); });
    }

    const channelNameFor = (metadata: any) =>
      metadata?.channel_name || channelNameById.get(metadata?.channel_id || metadata?.channel) || null;

    const enrichedConflicts = (conflicts || []).map(c => {
      const linkedFact = (c.previous_fact_id && factById.get(c.previous_fact_id))
        || factBySubject.get(normSubject(c.subject));
      // An explicit conflict reference wins over a newer, unrelated message.
      // Legacy conflicts without a reference retain their existing fallback.
      const proposed = c.new_event_id
        ? conflictEventById.get(c.new_event_id) || null
        : latestEventBySubject.get(normSubject(c.subject)) || null;
      if (proposed) {
        const meta = typeof proposed.raw?.metadata === 'string' ? JSON.parse(proposed.raw.metadata) : proposed.raw?.metadata;
        proposed.channel_name = channelNameFor(meta);
        proposed.author_avatar = meta?.author?.avatar_url || null;
        proposed.source_url = buildSourceUrl(proposed.raw?.source || null, meta);
      }
      return {
        ...c,
        currentState: linkedFact?.current_state || null,
        proposedEvent: proposed,
      };
    });

    const rawTimestamps = new Map((rawEventsInPeriod || []).map(r => [r.id, r.timestamp]));
    const rawSources = new Map((rawEventsInPeriod || []).map(r => {
      const metadata = typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata;
      return [r.id, { source: r.source, author: metadata?.author?.name || r.author_id, content: r.content, metadata }];
    }));


    function buildSourceUrl(source: string | null, metadata: any): string | null {
      if (!source || !metadata) return null;
      if (source === 'figma' && metadata.file_key) {
        let url = `https://www.figma.com/file/${metadata.file_key}`;
        if (metadata.version_id) url += `?version-id=${metadata.version_id}`;
        else if (metadata.comment_id) url += `?comment-id=${metadata.comment_id}`;
        return url;
      }
      if (source === 'gdocs' && metadata.doc_id && metadata.comment_id) {
        return `https://docs.google.com/document/d/${metadata.doc_id}/edit?disco=${metadata.comment_id}`;
      }
      if (source === 'slack' && metadata.team_id && (metadata.channel_id || metadata.channel) && metadata.message_id) {
        const channel = metadata.channel_id || metadata.channel;
        return `https://app.slack.com/client/${metadata.team_id}/${channel}/${metadata.message_id}`;
      }
      if (source === 'linear' && metadata.url) return metadata.url;
      return null;
    }

    // Enrich fact history with source/author/content/source_url
    const evidenceRawEventIds = [...new Set((history || []).flatMap((h: any) => h.evidence || []).filter(Boolean))];

    const candidateRawEventMap = new Map<string, string>();
    for (const c of (candidateLinks || [])) {
      candidateRawEventMap.set(c.id, c.raw_event_id);
    }

    const rawEventIdsToFetch = [...new Set([...evidenceRawEventIds, ...candidateRawEventMap.values()])];
    const rawEventMap = new Map<string, { source: string | null; author: string | null; avatar_url: string | null; content: string | null; metadata: any; source_url: string | null }>();
    if (rawEventIdsToFetch.length > 0) {
      const { data: rawEventsForHistory, error: rawHistError } = await supabase
        .from('raw_events')
        .select('id, source, author_id, content, metadata')
        .in('id', rawEventIdsToFetch);

      if (rawHistError) throw rawHistError;
      for (const r of (rawEventsForHistory || [])) {
        const metadata = typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata;
        rawEventMap.set(r.id, {
          source: r.source,
          author: metadata?.author?.name || r.author_id,
          avatar_url: metadata?.author?.avatar_url || null,
          content: r.content,
          metadata,
          source_url: buildSourceUrl(r.source, metadata),
        });
      }
    }

    const enrichedHistory = (history || []).map((h: any) => {
      const rawEventId = (h.evidence?.length > 0 && h.evidence[0]) || candidateRawEventMap.get(h.event_id);
      const raw = rawEventId ? rawEventMap.get(rawEventId) : undefined;
      return {
        ...h,
        source: raw?.source || null,
        author: raw?.author || null,
        avatar_url: raw?.avatar_url || null,
        content: raw?.content || null,
        source_url: raw?.source_url || null,
        channel_name: channelNameFor(raw?.metadata),
      };
    });

    let whatChanged: any[] = [];
    if (rawIds.length > 0) {
      whatChanged = (periodCandidates || []).map(e => {
        const raw = rawSources.get(e.raw_event_id);
        return {
          ...e,
          source_timestamp: rawTimestamps.get(e.raw_event_id),
          source: raw?.source,
          author: raw?.author,
          content: raw?.content,
          source_url: buildSourceUrl(raw?.source || null, raw?.metadata),
        };
      }).sort((a, b) => new Date(b.source_timestamp || b.created_at).getTime() - new Date(a.source_timestamp || a.created_at).getTime());
    }

    let recentEvents: any[] = [];
    if (allRawEvents && allRawEvents.length > 0) {
      const recentTimestamps = new Map(allRawEvents.map(r => [r.id, r.timestamp]));
      const recentSources = new Map(allRawEvents.map(r => {
        const metadata = typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata;
        return [r.id, { source: r.source, author: metadata?.author?.name || r.author_id, avatar_url: metadata?.author?.avatar_url || null }];
      }));

      const recentDetails = new Map(allRawEvents.map(r => {
        const metadata = typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata;
        return [r.id, { content: r.content, metadata }];
      }));

      recentEvents = (recentCandidates || []).map(e => {
        const raw = recentDetails.get(e.raw_event_id);
        const meta = raw?.metadata || {};
        return {
          ...e,
          source_timestamp: recentTimestamps.get(e.raw_event_id),
          source: recentSources.get(e.raw_event_id)?.source,
          author: recentSources.get(e.raw_event_id)?.author,
          avatar_url: recentSources.get(e.raw_event_id)?.avatar_url || null,
          content: raw?.content,
          source_url: buildSourceUrl(recentSources.get(e.raw_event_id)?.source || null, raw?.metadata),
          channel_name: channelNameFor(meta),
        };
      }).sort((a, b) => new Date(b.source_timestamp || b.created_at).getTime() - new Date(a.source_timestamp || a.created_at).getTime());
    }

    const lastReadAt = readState?.last_read_at || null;
    const lastReadMs = lastReadAt ? new Date(lastReadAt).getTime() : null;
    const updatesSinceRead = recentEvents.filter((e: any) => {
      if (e.status === 'pending') return false;
      if (!lastReadMs) return true;
      const time = new Date(e.source_timestamp || e.created_at).getTime();
      return time > lastReadMs;
    });
    const sources = (integrations || []).map((integration: any) => ({
      id: integration.id,
      source: integration.source,
      status: integration.status,
      last_sync_at: integration.last_sync_at,
      config: {
        channel_count: Array.isArray(integration.config?.channel_ids) ? integration.config.channel_ids.length : undefined,
        team_count: Array.isArray(integration.config?.team_ids) ? integration.config.team_ids.length : undefined,
        file_key: integration.config?.file_key,
        import_history: integration.config?.import_history === true,
      },
    }));

    return NextResponse.json({
      projectId,
      period,
      project,
      stats: {
        facts: factsCount ?? 0,
        events: eventsCount ?? 0,
        openConflicts: conflictsCount ?? 0,
        activeIntegrations: integrationsCount ?? 0,
        pendingEvents: pendingEventsCount ?? 0,
        deadLettered: deadLetteredCount ?? 0,
      },
      currentState: facts,
      history: enrichedHistory,
      conflicts: enrichedConflicts || [],
      recentEvents: recentEvents || [],
      updatesSinceRead,
      pendingCandidates: (pendingCandidates || []).map((e: any) => {
        const metadata = typeof e.raw?.metadata === 'string' ? JSON.parse(e.raw.metadata) : e.raw?.metadata;
        return {
          id: e.id,
          subject: e.subject,
          action: e.action,
          event_type: e.event_type,
          confidence: e.confidence,
          reason: e.reason,
          created_at: e.created_at,
          source: e.raw?.source || null,
          author: metadata?.author?.name || e.raw?.author_id || null,
          channel_name: channelNameFor(metadata),
          content: e.raw?.content || null,
          timestamp: e.raw?.timestamp || null,
        };
      }),
      read: {
        lastReadAt,
        lastVisitedAt: readState?.last_visited_at || null,
      },
      sources,
      whatChanged: whatChanged || [],
    });

  } catch (error) {
    console.error('Error fetching project state:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
