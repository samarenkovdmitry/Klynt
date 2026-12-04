import { createHash, randomBytes } from 'crypto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export const API_KEY_PREFIX = 'klynt_';

export interface ApiKeyRecord {
  id: string;
  project_id: string;
  name: string;
  key_prefix: string;
  created_by: string | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export function generateApiKey(): { key: string; hash: string; prefix: string } {
  const key = API_KEY_PREFIX + randomBytes(24).toString('base64url');
  return {
    key,
    hash: hashApiKey(key),
    prefix: key.slice(0, API_KEY_PREFIX.length + 6),
  };
}

export function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

function extractKey(authHeader: string | null, apiKeyHeader: string | null): string | null {
  if (authHeader?.startsWith('Bearer ')) return authHeader.slice(7).trim();
  return apiKeyHeader?.trim() || null;
}

// Returns the active key row for the presented secret, or null.
// last_used_at is refreshed fire-and-forget — never blocks the request.
export async function verifyApiKey(headers: Headers): Promise<ApiKeyRecord | null> {
  const key = extractKey(headers.get('authorization'), headers.get('x-api-key'));
  if (!key || !key.startsWith(API_KEY_PREFIX)) return null;

  const { data, error } = await supabase
    .from('project_api_keys')
    .select('id, project_id, name, key_prefix, created_by, created_at, last_used_at, revoked_at')
    .eq('key_hash', hashApiKey(key))
    .is('revoked_at', null)
    .single();

  if (error || !data) return null;

  supabase
    .from('project_api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', data.id)
    .then(() => {});

  return data as ApiKeyRecord;
}
