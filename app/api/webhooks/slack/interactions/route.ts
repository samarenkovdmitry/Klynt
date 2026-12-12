import { NextRequest, NextResponse } from 'next/server';
import { verifySlackSignature } from '@/lib/slack-verify';
import { ACTION } from '@/lib/slack-notify';
import { applyConflictDecision } from '@/lib/resolve-conflict';
import {
  getCandidateEvent,
  updateCandidateEventStatus,
  listProjectFacts,
  getIntegration,
  getConflict,
} from '@/lib/db/queries';
import { applyCandidateToFacts, STATE_CHANGING_EVENTS } from '@/lib/pipeline';
import { supabase } from '@/lib/db/supabase';

// The click must come from the Slack workspace that owns the integration —
// the button is signed by Slack but channel guests or a second workspace
// sharing the project must not steer its record.
async function assertWorkspace(projectId: string, teamId?: string): Promise<boolean> {
  const integration = await getIntegration(projectId, 'slack');
  if (!integration?.config?.team_id || !teamId) return false;
  return integration.config.team_id === teamId;
}

// Slack posts interactive payloads as application/x-www-form-urlencoded with
// a single `payload` field containing the JSON body.
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    if (!verifySlackSignature(request, rawBody)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const params = new URLSearchParams(rawBody);
    const payloadJson = params.get('payload');
    if (!payloadJson) {
      return NextResponse.json({ error: 'No payload' }, { status: 400 });
    }
    const payload = JSON.parse(payloadJson);

    if (payload.type !== 'block_actions') {
      return NextResponse.json({ received: true });
    }

    const action = payload.actions?.[0];
    if (!action?.action_id) {
      return NextResponse.json({ received: true });
    }

    const [actionId, entityId] = action.action_id.split(':');
    // Whoever can see the watched channel can answer — the trust boundary is
    // the channel membership itself, matching "the team decides in Slack".
    const teamId: string | undefined = payload.team?.id;
    const slackUser = {
      id: payload.user?.id || 'slack',
      label: payload.user?.profile?.real_name || payload.user?.name || payload.user?.id,
    };

    let resultText = '';
    let success = false;

    switch (actionId) {
      case ACTION.CANDIDATE_CONFIRM: {
        const candidate = await getCandidateEvent(entityId);
        if (!candidate || !(await assertWorkspace(candidate.project_id, teamId))) {
          resultText = 'Not authorized';
          break;
        }
        if (candidate.status !== 'pending') {
          resultText = 'Already handled';
          break;
        }
        const { data: raw } = await supabase
          .from('raw_events')
          .select('id, timestamp, source, source_event_id, metadata')
          .eq('id', candidate.raw_event_id)
          .single();
        if (raw && STATE_CHANGING_EVENTS.includes(candidate.event_type)) {
          const projectFacts = await listProjectFacts(candidate.project_id);
          await applyCandidateToFacts(candidate.project_id, raw, candidate, {
            event_type: candidate.event_type as any,
            subject: candidate.subject,
            action: candidate.action,
            confidence: candidate.confidence,
            importance: candidate.importance as any,
            reason: candidate.reason || '',
            related_entities: candidate.related_entities || [],
            potential_impacts: candidate.potential_impacts || [],
          }, projectFacts, slackUser);
        }
        await updateCandidateEventStatus(candidate.id, 'confirmed', slackUser);
        resultText = `✅ Confirmed by <@${slackUser.id}>`;
        success = true;
        break;
      }

      case ACTION.CANDIDATE_REJECT: {
        const candidate = await getCandidateEvent(entityId);
        if (!candidate || !(await assertWorkspace(candidate.project_id, teamId))) {
          resultText = 'Not authorized';
          break;
        }
        if (candidate.status !== 'pending') {
          resultText = 'Already handled';
          break;
        }
        await updateCandidateEventStatus(candidate.id, 'rejected', slackUser);
        resultText = `✖️ Dismissed by <@${slackUser.id}>`;
        success = true;
        break;
      }

      case ACTION.CONFLICT_ACCEPT:
      case ACTION.CONFLICT_KEEP:
      case ACTION.CONFLICT_CLARIFY: {
        const conflict = await getConflict(entityId);
        if (!conflict || !(await assertWorkspace(conflict.project_id, teamId))) {
          resultText = 'Not authorized';
          break;
        }
        const decision =
          actionId === ACTION.CONFLICT_ACCEPT ? 'accept_new'
          : actionId === ACTION.CONFLICT_KEEP ? 'keep_current'
          : 'clarify';
        // A second click on an already-settled dispute must not rewrite it.
        if (conflict.status !== 'unresolved') {
          resultText = 'Already resolved';
          break;
        }
        const result = await applyConflictDecision({
          conflictId: entityId,
          decision,
          user: slackUser,
        });
        if (result.kind === 'not_found') {
          resultText = 'Conflict not found';
          break;
        }
        resultText =
          decision === 'accept_new' ? `✅ New state accepted by <@${slackUser.id}>`
          : decision === 'keep_current' ? `↩️ Current state kept by <@${slackUser.id}>`
          : `💬 Marked for discussion by <@${slackUser.id}>`;
        success = true;
        break;
      }

      default:
        resultText = 'Unknown action';
    }

    // Replace the card so nobody double-answers it.
    if (payload.response_url && (success || resultText === 'Already handled' || resultText === 'Already resolved')) {
      const original = payload.message?.blocks?.find((b: any) => b.type === 'header')?.text?.text || 'Decision card';
      await fetch(payload.response_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          replace_original: true,
          text: `${original}\n${resultText}`,
        }),
      }).catch(err => console.error('response_url update failed:', err));
    }

    return NextResponse.json({ received: true, result: resultText });
  } catch (error) {
    console.error('Error processing Slack interaction:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
