import { createHmac, timingSafeEqual } from 'crypto';
import type { NextRequest } from 'next/server';

const SLACK_SIGNING_SECRET = process.env.SLACK_SIGNING_SECRET;
const MAX_SIGNATURE_AGE_MS = 5 * 60 * 1000;

// Verify X-Slack-Signature: HMAC-SHA256 of "v0:{timestamp}:{rawBody}"
// with the app signing secret, plus a 5-minute window against replays.
export function verifySlackSignature(request: NextRequest, rawBody: string): boolean {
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
