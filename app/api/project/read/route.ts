import { NextRequest, NextResponse } from 'next/server';
import { getProject } from '@/lib/db/queries';
import { getSessionUser, unauthorizedResponse } from '@/lib/api-auth';
import { supabase } from '@/lib/db/supabase';

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json().catch(() => ({}));
    const projectId = typeof body.projectId === 'string' ? body.projectId : null;
    const through = typeof body.through === 'string' ? new Date(body.through) : new Date();
    if (!projectId || Number.isNaN(through.getTime())) {
      return NextResponse.json({ error: 'projectId and a valid through timestamp are required' }, { status: 400 });
    }
    if (through.getTime() > Date.now() + 60_000) {
      return NextResponse.json({ error: 'through cannot be in the future' }, { status: 400 });
    }

    const project = await getProject(projectId, user.id);
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from('project_user_state')
      .upsert({
        project_id: projectId,
        user_id: user.id,
        last_read_at: through.toISOString(),
        last_visited_at: now,
        updated_at: now,
      }, { onConflict: 'project_id,user_id' });

    if (error) throw error;
    return NextResponse.json({ ok: true, lastReadAt: through.toISOString() });
  } catch (error) {
    console.error('Error marking project updates as read:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
