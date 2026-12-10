import { NextRequest, NextResponse } from 'next/server';
import { getProject, getConflict } from '@/lib/db/queries';
import { getSessionUser, unauthorizedResponse } from '@/lib/api-auth';
import { applyConflictDecision } from '@/lib/resolve-conflict';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const { id } = await params;

  try {
    const user = await getSessionUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json().catch(() => ({}));
    const { decision, newState, resolution } = body;

    const conflict = await getConflict(id);
    if (!conflict) {
      return NextResponse.json({ error: 'Conflict not found' }, { status: 404 });
    }

    const project = await getProject(conflict.project_id, user.id);
    if (!project) {
      return NextResponse.json({ error: 'Conflict not found' }, { status: 404 });
    }

    const result = await applyConflictDecision({
      conflictId: id,
      decision,
      newState,
      resolution,
      user: { id: user.id, label: user.email },
    });

    if (result.kind === 'not_found') {
      return NextResponse.json({ error: 'Conflict not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, conflict: result.conflict });
  } catch (error) {
    console.error('Error resolving conflict:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
