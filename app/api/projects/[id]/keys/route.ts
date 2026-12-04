import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getProject } from '@/lib/db/queries';
import { getSessionUser, unauthorizedResponse } from '@/lib/api-auth';
import { generateApiKey } from '@/lib/api-keys';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function requireProject(request: NextRequest, id: string) {
  const user = await getSessionUser();
  if (!user) return { error: unauthorizedResponse() };
  const project = await getProject(id, user.id);
  if (!project) {
    return { error: NextResponse.json({ error: 'Project not found' }, { status: 404 }) };
  }
  return { user, project };
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const { id } = await params;
  try {
    const auth = await requireProject(request, id);
    if ('error' in auth) return auth.error;

    const { data, error } = await supabase
      .from('project_api_keys')
      .select('id, name, key_prefix, created_at, last_used_at')
      .eq('project_id', id)
      .is('revoked_at', null)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ keys: data || [] });
  } catch (error) {
    console.error('Error listing API keys:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const { id } = await params;
  try {
    const auth = await requireProject(request, id);
    if ('error' in auth) return auth.error;

    const body = await request.json().catch(() => ({}));
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 60) : 'Default';

    const { key, hash, prefix } = generateApiKey();
    const { data, error } = await supabase
      .from('project_api_keys')
      .insert({ project_id: id, name, key_hash: hash, key_prefix: prefix, created_by: auth.user.id })
      .select('id, name, key_prefix, created_at')
      .single();

    if (error) throw error;
    // The plaintext key is returned exactly once — store only the hash.
    return NextResponse.json({ key, record: data });
  } catch (error) {
    console.error('Error creating API key:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const { id } = await params;
  try {
    const auth = await requireProject(request, id);
    if ('error' in auth) return auth.error;

    const keyId = new URL(request.url).searchParams.get('keyId');
    if (!keyId) {
      return NextResponse.json({ error: 'keyId is required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('project_api_keys')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', keyId)
      .eq('project_id', id);

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error revoking API key:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
