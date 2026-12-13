// Slack outbound notifications: decision/conflict cards with action buttons.
// Button clicks land on POST /api/webhooks/slack/interactions — the card's
// action_id encodes what to do (klynt_candidate_confirm:<id> etc).
import { getIntegration } from '@/lib/db/queries';
import { decryptToken } from '@/lib/crypto';
import type { CandidateEvent, Conflict } from '@/lib/types/events';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://klynt.one';

export const ACTION = {
  CANDIDATE_CONFIRM: 'klynt_candidate_confirm',
  CANDIDATE_REJECT: 'klynt_candidate_reject',
  CONFLICT_ACCEPT: 'klynt_conflict_accept',
  CONFLICT_KEEP: 'klynt_conflict_keep',
  CONFLICT_CLARIFY: 'klynt_conflict_clarify',
} as const;

async function slackPost(token: string, method: string, body: Record<string, any>) {
  const res = await fetch(`https://slack.com/api/${method}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

function button(text: string, actionId: string, value: string, style?: 'primary' | 'danger') {
  return {
    type: 'button',
    text: { type: 'plain_text', text, emoji: true },
    action_id: `${actionId}:${value}`,
    value,
    ...(style ? { style } : {}),
  };
}

function cardBlocks(opts: {
  header: string;
  body: string;
  buttons: ReturnType<typeof button>[];
  url?: string;
}) {
  const blocks: any[] = [
    { type: 'header', text: { type: 'plain_text', text: opts.header, emoji: true } },
    { type: 'section', text: { type: 'mrkdwn', text: opts.body } },
    {
      type: 'actions',
      elements: [
        ...opts.buttons,
        ...(opts.url
          ? [{
              type: 'button',
              text: { type: 'plain_text', text: 'Open in Klynt', emoji: true },
              url: opts.url,
              action_id: 'klynt_open_url',
            }]
          : []),
      ],
    },
  ];
  return blocks;
}

async function notify(projectId: string, preferredChannel: string | undefined, text: string, blocks: any[]) {
  const integration = await getIntegration(projectId, 'slack');
  if (!integration?.access_token_encrypted) return false;

  const channelIds: string[] = integration.config?.channel_ids || [];
  const channel = preferredChannel && channelIds.includes(preferredChannel)
    ? preferredChannel
    : channelIds[0];
  if (!channel) return false;

  const token = decryptToken(integration.access_token_encrypted);
  let res = await slackPost(token, 'chat.postMessage', { channel, text, blocks });
  if (!res.ok && res.error === 'not_in_channel') {
    await slackPost(token, 'conversations.join', { channel });
    res = await slackPost(token, 'chat.postMessage', { channel, text, blocks });
  }
  if (!res.ok) {
    console.error('Slack notify failed:', res.error, 'channel:', channel, 'project:', projectId);
    return false;
  }
  return true;
}

// Channel where the source event came from — the conversation the card is
// about is the one teammates will recognise.
function eventChannel(rawEvent: any): string | undefined {
  return rawEvent?.metadata?.channel;
}

export async function notifyPendingCandidate(projectId: string, candidate: CandidateEvent, rawEvent: any) {
  try {
    const summary = candidate.decision_summary || candidate.reason || '';
    const body =
      `*${candidate.subject}* — ${candidate.action || candidate.event_type}\n` +
      (summary ? `>${summary}\n` : '') +
      `Confidence: ${Math.round((candidate.confidence || 0) * 100)}% — needs a human call`;
    const url = `${SITE_URL}/project`;
    return await notify(projectId, eventChannel(rawEvent), `Possible decision: ${candidate.subject}`, cardBlocks({
      header: '🔔 Possible decision detected',
      body,
      url,
      buttons: [
        button('✅ Confirm', ACTION.CANDIDATE_CONFIRM, candidate.id, 'primary'),
        button('✖️ Dismiss', ACTION.CANDIDATE_REJECT, candidate.id),
      ],
    }));
  } catch (error) {
    console.error('notifyPendingCandidate failed:', error);
    return false;
  }
}

// The same summary the email digest carries, posted to the project's watched
// channel — the digest should land where the team already reads, not only in
// an inbox.
export async function notifySlackDigest(
  project: { id: string; name: string; slug?: string },
  summary: { headline: string; bullets: string[]; needsAttention: string[] },
) {
  try {
    const url = `${SITE_URL}/project/${project.slug || project.id}`;
    const blocks: any[] = [
      { type: 'header', text: { type: 'plain_text', text: `📊 Klynt digest — ${project.name}`, emoji: true } },
      { type: 'section', text: { type: 'mrkdwn', text: `*${summary.headline}*` } },
    ];
    if (summary.bullets?.length) {
      blocks.push({ type: 'section', text: { type: 'mrkdwn', text: summary.bullets.map(b => `• ${b}`).join('\n') } });
    }
    if (summary.needsAttention?.length) {
      blocks.push({
        type: 'section',
        text: { type: 'mrkdwn', text: `⚠️ *Needs attention:*\n${summary.needsAttention.map(b => `• ${b}`).join('\n')}` },
      });
    }
    blocks.push({
      type: 'actions',
      elements: [{
        type: 'button',
        text: { type: 'plain_text', text: 'Open in Klynt', emoji: true },
        url,
        action_id: 'klynt_open_url',
      }],
    });
    return await notify(project.id, undefined, `Klynt digest — ${project.name}: ${summary.headline}`, blocks);
  } catch (error) {
    console.error('notifySlackDigest failed:', error);
    return false;
  }
}

export async function notifyConflict(projectId: string, conflict: Conflict, rawEvent: any, detail?: { current?: string; proposed?: string }) {
  try {
    const body =
      `*${conflict.subject}*\n` +
      (conflict.description ? `>${conflict.description}\n` : '') +
      (detail?.current ? `Current: \`${detail.current}\`\n` : '') +
      (detail?.proposed ? `Proposed: \`${detail.proposed}\`\n` : '');
    const url = `${SITE_URL}/project`;
    return await notify(projectId, eventChannel(rawEvent), `Decision conflict: ${conflict.subject}`, cardBlocks({
      header: '⚠️ Decision conflict',
      body,
      url,
      buttons: [
        button('✅ Accept new', ACTION.CONFLICT_ACCEPT, conflict.id, 'primary'),
        button('↩️ Keep current', ACTION.CONFLICT_KEEP, conflict.id),
        button('💬 Needs discussion', ACTION.CONFLICT_CLARIFY, conflict.id),
      ],
    }));
  } catch (error) {
    console.error('notifyConflict failed:', error);
    return false;
  }
}
