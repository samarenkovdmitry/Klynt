import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { SlackWebhookEvent } from '@/lib/types/events';
import { createRawEvent, getIntegrationsByTeamId, updateIntegrationLastSync } from '@/lib/db/queries';
import { decryptToken } from '@/lib/crypto';
import { isContentExcluded } from '@/lib/filters';
import { resolveSlackMessageEvent } from '@/lib/slack-events';
import { triggerEventProcessing } from '@/lib/trigger-processing';

const SLACK_SIGNING_SECRET = process.env.SLACK_SIGNING_SECRET;
const MAX_SIGNATURE_AGE_MS = 5 * 60 * 1000;

// Verify X-Slack-Signature: HMAC-SHA256 of "v0:{timestamp}:{rawBody}"
// with the app signing secret, plus a 5-minute window against replays.
function verifySlackSignature(request: NextRequest, rawBody: string): boolean {
  if (!SLACK_SIGNING_SECRET) {
    console.error('SLACK_SIGNING_SECRET not configured — rejecting request');
    return false;
  }
  const signature = request.headers.get('x-slack-signature');
  const timestamp = request.headers.get('x-slack-request-timestamp');
  if (!signature || !timestamp) return false;

  if (Math.abs(Date.now() - parseInt(timestamp, 10) * 1000) > MAX_SIGNATURE_AGE_MS) {
    return false;
  }

  const expected = `v0=${createHmac('sha256', SLACK_SIGNING_SECRET)
    .update(`v0:${timestamp}:${rawBody}`)
    .digest('hex')}`;

  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    if (!verifySlackSignature(request, rawBody)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const body = JSON.parse(rawBody) as SlackWebhookEvent;

    // Handle URL verification (Slack sends this when webhook is created)
    if (body.type === 'url_verification') {
      return NextResponse.json({ challenge: (body as any).challenge });
    }

    // Extract the actual event
    const slackEvent = body.event;
    if (!slackEvent) {
      return NextResponse.json({ error: 'No event in payload' }, { status: 400 });
    }

    // Only process message events
    if (slackEvent.type !== 'message') {
      return NextResponse.json({ received: true });
    }

    // Route system noise, edits and plain messages — see resolveSlackMessageEvent.
    const resolved = resolveSlackMessageEvent(slackEvent, (body as any).event_ts);
    if (resolved.kind === 'skip') {
      return NextResponse.json({ received: true });
    }
    const eventText = resolved.text;
    const sourceEventId = resolved.kind === 'edit'
      ? `${resolved.editedTs}:edit:${resolved.ts}`
      : resolved.ts;
    const eventUser = resolved.user;
    const eventTs = resolved.ts;
    const threadTs = resolved.threadTs;

    // One Slack workspace can serve several projects — fan the event out to
    // every integration that explicitly selected this channel.
    const integrations = await getIntegrationsByTeamId(body.team_id);
    if (integrations.length === 0) {
      console.error('No Slack integration found for team:', body.team_id);
      return NextResponse.json({ error: 'Integration not found' }, { status: 400 });
    }

    const eligible = integrations.filter((integration: any) => {
      const channelIds: string[] | undefined = integration.config?.channel_ids;
      if (!channelIds?.length || !channelIds.includes(slackEvent.channel)) return false;
      return !isContentExcluded(eventText, integration.config);
    });
    if (!eligible.length) {
      return NextResponse.json({ received: true });
    }

    // Resolve the author's profile so the UI can show a name, not a U-id
    let author: { id: string; name: string; avatar_url?: string } | undefined;
    if (eventUser) {
      const info = await fetch(
        `https://slack.com/api/users.info?user=${eventUser}`,
        { headers: { Authorization: `Bearer ${decryptToken(eligible[0].access_token_encrypted)}` } },
      ).then(r => r.json()).catch(() => null);
      if (info?.ok && info.user) {
        const profile = info.user.profile || {};
        author = {
          id: eventUser,
          name: profile.display_name || profile.real_name || info.user.real_name || eventUser,
          avatar_url: profile.image_48 || profile.image_32,
        };
      }
    }

    // Store the raw event per subscribed project
    const eventIds: string[] = [];
    for (const integration of eligible) {
      const rawEvent = await createRawEvent({
        project_id: integration.project_id,
        source: 'slack' as const,
        source_event_id: sourceEventId,
        event_type: 'message' as const,
        author_id: eventUser,
        timestamp: new Date(parseFloat(eventTs) * 1000).toISOString(),
        content: eventText,
        metadata: {
          channel: slackEvent.channel,
          thread_ts: threadTs,
          parent_user_id: slackEvent.parent_user_id,
          subtype: slackEvent.subtype,
          team_id: body.team_id,
          event_id: body.event_id,
          ...(resolved.kind === 'edit' ? { edited_message_ts: resolved.editedTs } : {}),
          ...(author ? { author } : {}),
        },
      });
      eventIds.push(rawEvent.id);
      await updateIntegrationLastSync(integration.id);
      triggerEventProcessing(integration.project_id, request);
    }

    console.log('Slack message stored for', eventIds.length, 'project(s):', eventIds);

    return NextResponse.json({ received: true, event_ids: eventIds });

  } catch (error) {
    console.error('Error processing Slack webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
