// Linear write-back: when a Linear issue event conflicts with a recorded
// decision, leave a comment on that issue — the person who moved the ticket
// learns about the mismatch right where it happened.
import { linearGraphQL } from '@/lib/linear/client';
import { getIntegration, getProject } from '@/lib/db/queries';
import { decryptToken } from '@/lib/crypto';
import type { Conflict } from '@/lib/types/events';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://klynt.one';

// Our own comments come back through the webhook — the prefix lets the
// ingest path skip them before they become candidates.
export const KLYNT_COMMENT_PREFIX = '⚠️ Klynt —';

export function isKlyntComment(body?: string | null): boolean {
  return !!body && body.trimStart().startsWith('⚠️ Klynt');
}

export async function notifyLinearConflict(
  projectId: string,
  conflict: Conflict,
  rawEvent: any,
  detail?: { current?: string; proposed?: string },
): Promise<boolean> {
  try {
    if (rawEvent?.source !== 'linear' || rawEvent?.metadata?.type !== 'Issue') return false;
    // source_event_id is `${issueUuid}:${webhookTimestamp}` — the first part
    // is the id commentCreate needs.
    const issueId = typeof rawEvent.source_event_id === 'string'
      ? rawEvent.source_event_id.split(':')[0]
      : null;
    if (!issueId) return false;

    const integration = await getIntegration(projectId, 'linear');
    if (!integration?.access_token_encrypted) return false;
    const token = decryptToken(integration.access_token_encrypted);

    const project = await getProject(projectId).catch(() => null);
    const url = project?.slug ? `${SITE_URL}/project/${project.slug}` : SITE_URL;

    const body = [
      `${KLYNT_COMMENT_PREFIX} this change conflicts with a recorded decision.`,
      '',
      `**${conflict.subject}**`,
      conflict.description || '',
      detail?.current ? `Recorded decision: \`${detail.current}\`` : '',
      detail?.proposed ? `This change proposes: \`${detail.proposed}\`` : '',
      '',
      `Resolve it in Klynt: ${url}`,
    ].filter(l => l !== '').join('\n');

    const res = await linearGraphQL(token, `
      mutation CommentCreate($input: CommentCreateInput!) {
        commentCreate(input: $input) { success }
      }`, { input: { issueId, body } });

    if (!res?.data?.commentCreate?.success) {
      console.error('Linear notify failed:', JSON.stringify(res?.errors || res), 'issue:', issueId);
      return false;
    }
    return true;
  } catch (error) {
    console.error('notifyLinearConflict failed:', error);
    return false;
  }
}
