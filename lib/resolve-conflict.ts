import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Slack button clicks carry a Slack user id, not an auth.users uuid — only
// persist the FK when the id is a real uuid, labels keep the identity.
function asUserId(id?: string | null): string | null {
  return id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
}

export interface ResolvedBy {
  id: string;
  label?: string;
}

export interface ConflictDecisionInput {
  conflictId: string;
  decision: string;
  newState?: string;
  resolution?: string;
  user: ResolvedBy;
}

// Shared conflict-resolution body used by the dashboard route and the Slack
// interactions endpoint. Returns { kind, conflict } — kind tells the caller
// whether this was a real resolution or just a mark.
export async function applyConflictDecision(input: ConflictDecisionInput) {
  const { conflictId, decision, resolution } = input;
  let { newState } = input;
  const user = input.user;

  const { data: conflict, error: conflictError } = await supabase
    .from('conflicts')
    .select()
    .eq('id', conflictId)
    .single();

  if (conflictError) throw conflictError;
  if (!conflict) {
    return { kind: 'not_found' as const };
  }

  // "Needs clarification" is not a resolution — the conflict stays open
  // and keeps counting toward attention. The mark lives in `resolution`
  // so a later real decision simply overwrites it.
  if (decision === 'clarify' || decision === 'reopen') {
    const { data, error } = await supabase
      .from('conflicts')
      .update({
        resolution: decision === 'clarify' ? 'needs_clarification' : null,
        resolution_source: decision === 'clarify' ? 'manual' : null,
        resolved_by_user_id: decision === 'clarify' ? asUserId(user.id) : null,
        resolved_by_label: decision === 'clarify' ? user.label : null,
      })
      .eq('id', conflictId)
      .eq('status', 'unresolved')
      .select()
      .single();
    if (error) throw error;
    return { kind: 'marked' as const, conflict: data };
  }

  // Find the related fact via the explicit link first; the subject string
  // drifts in casing/spelling between events, so it is only a fallback.
  // The proposed event is independent — fetch it in parallel.
  const proposedEventPromise = conflict.new_event_id
    ? supabase
        .from('candidate_events')
        .select('scope, decision_summary, reason, action')
        .eq('id', conflict.new_event_id)
        .maybeSingle()
    : Promise.resolve({ data: null });

  let fact = null;
  if (conflict.previous_fact_id) {
    const { data } = await supabase
      .from('project_facts')
      .select()
      .eq('id', conflict.previous_fact_id)
      .maybeSingle();
    fact = data;
  }
  if (!fact) {
    const { data } = await supabase
      .from('project_facts')
      .select()
      .eq('project_id', conflict.project_id)
      .ilike('subject', conflict.subject.replace(/[%_]/g, ''))
      .order('last_updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    fact = data;
  }

  const { data: proposedEvent } = await proposedEventPromise;

  // The dashboard sends newState explicitly; Slack buttons only say
  // "accept_new" — fall back to the proposed event's action.
  if (decision === 'accept_new' && !newState && proposedEvent?.action) {
    newState = proposedEvent.action;
  }

  let finalState = fact?.current_state;
  let finalResolution = resolution;

  // Event actions are not decision states: accepting or keeping them
  // must settle the fact on a real decision state, otherwise the card
  // keeps showing "needs decision" after the conflict is resolved.
  const DECISION_STATE: Record<string, string> = {
    add: 'approved', added: 'approved',
    approve: 'approved', confirmed: 'approved',
    modify: 'approved', modified: 'approved', change: 'approved',
    remove: 'out_of_scope', removed: 'out_of_scope',
    reject: 'out_of_scope', rejected: 'out_of_scope',
    in_progress: 'in_progress',
  };

  if (fact) {
    if (decision === 'accept_new' && newState) {
      finalState = DECISION_STATE[newState] || newState;
      finalResolution = resolution || `Accepted: ${finalState}`;
    } else if (decision === 'keep_current') {
      finalState = DECISION_STATE[fact.current_state] || fact.current_state;
      finalResolution = resolution || `Kept current state: ${finalState}`;
    }

    if (!finalResolution) {
      finalResolution = 'Resolved manually';
    }

    // Find an event to reference in history
    let eventId = conflict.new_event_id;
    if (!eventId) {
      const { data: candidate } = await supabase
        .from('candidate_events')
        .select('id')
        .eq('project_id', conflict.project_id)
        .ilike('subject', conflict.subject.replace(/[%_]/g, ''))
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      eventId = candidate?.id;
    }

    const nextValue = {
      ...(fact.current_value || {}),
      ...(proposedEvent?.scope ? { scope: proposedEvent.scope } : {}),
      ...(proposedEvent?.decision_summary ? { decision_summary: proposedEvent.decision_summary } : {}),
    };
    await supabase
      .from('project_facts')
      .update({
        current_state: finalState,
        current_value: nextValue,
        confidence: 0.9,
        evidence_summary: proposedEvent?.decision_summary || proposedEvent?.reason || finalResolution,
        last_updated_at: new Date().toISOString(),
      })
      .eq('id', fact.id);

    if (eventId) {
      await supabase.from('fact_history').insert({
        fact_id: fact.id,
        project_id: conflict.project_id,
        event_id: eventId,
        previous_state: fact.current_state,
        new_state: finalState,
        new_value: {
          ...(fact.current_value || {}),
          ...(proposedEvent?.scope ? { scope: proposedEvent.scope } : {}),
          ...(proposedEvent?.decision_summary ? { decision_summary: proposedEvent.decision_summary } : {}),
        },
        decided_by_user_id: asUserId(user.id),
        decided_by_label: user.label,
        decision_source: 'klynt',
        decided_at: new Date().toISOString(),
        confidence: 0.9,
        reason: finalResolution,
        evidence: [],
      });
    }
  } else if (decision === 'accept_new' && newState) {
    // A proposal can be the first known statement about a subject: accepting
    // it establishes the fact rather than silently losing the decision.
    finalState = DECISION_STATE[newState] || newState;
    finalResolution = resolution || `Accepted: ${finalState}`;
    const { data: createdFact, error: factError } = await supabase
      .from('project_facts')
      .insert({
        project_id: conflict.project_id,
        subject: conflict.subject,
        subject_type: 'design_component',
        fact_type: 'decision',
        current_state: finalState,
        current_value: {
          ...(proposedEvent?.scope ? { scope: proposedEvent.scope } : {}),
          ...(proposedEvent?.decision_summary ? { decision_summary: proposedEvent.decision_summary } : {}),
        },
        confidence: 0.9,
        importance: 'medium',
        evidence_summary: proposedEvent?.decision_summary || finalResolution,
        primary_event_id: conflict.new_event_id,
        last_updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (factError) throw factError;
    if (conflict.new_event_id) {
      await supabase.from('fact_history').insert({
        fact_id: createdFact.id,
        project_id: conflict.project_id,
        event_id: conflict.new_event_id,
        new_state: finalState,
        new_value: {
          ...(proposedEvent?.scope ? { scope: proposedEvent.scope } : {}),
          ...(proposedEvent?.decision_summary ? { decision_summary: proposedEvent.decision_summary } : {}),
        },
        decided_by_user_id: asUserId(user.id),
        decided_by_label: user.label,
        decision_source: 'klynt',
        decided_at: new Date().toISOString(),
        confidence: 0.9,
        reason: finalResolution,
        evidence: [],
      });
    }
  }

  const { data, error } = await supabase
    .from('conflicts')
    .update({
      status: 'resolved',
      resolution: finalResolution,
      resolution_source: 'manual',
      resolved_by_user_id: asUserId(user.id),
      resolved_by_label: user.label,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', conflictId)
    .select()
    .single();

  if (error) throw error;

  return { kind: 'resolved' as const, conflict: data };
}
