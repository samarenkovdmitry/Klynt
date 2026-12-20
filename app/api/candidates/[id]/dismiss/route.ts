import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser, unauthorizedResponse } from '@/lib/api-auth';
import { getProject, getCandidateEvent, updateCandidateEventStatus } from '@/lib/db/queries';

// POST /api/candidates/[id]/dismiss — hide a pending card without a verdict.
// Unlike reject ("the model read this wrong"), dismiss carries no signal
// about the content; it just takes the card off the review queue.
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const { id } = await params;
  try {
    const user = await getSessionUser();
    if (!user) return unauthorizedResponse();

    const candidate = await getCandidateEvent(id);
    if (!candidate) return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    const project = await getProject(candidate.project_id, user.id);
    if (!project) return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    if (candidate.status !== 'pending') {
      return NextResponse.json({ error: 'not_pending' }, { status: 409 });
    }

    await updateCandidateEventStatus(candidate.id, 'dismissed', { id: user.id, label: user.email });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error dismissing candidate:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
