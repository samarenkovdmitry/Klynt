import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser, unauthorizedResponse } from '@/lib/api-auth';
import { getProject, getCandidateEvent, updateCandidateEventStatus } from '@/lib/db/queries';

// POST /api/candidates/[id]/undismiss — bring a dismissed card back to the
// review queue. Undoes the quiet hide, so the candidate is pending again.
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const { id } = await params;
  try {
    const user = await getSessionUser();
    if (!user) return unauthorizedResponse();

    const candidate = await getCandidateEvent(id);
    if (!candidate) return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    const project = await getProject(candidate.project_id, user.id);
    if (!project) return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    if (candidate.status !== 'dismissed') {
      return NextResponse.json({ error: 'not_dismissed' }, { status: 409 });
    }

    await updateCandidateEventStatus(candidate.id, 'pending');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error restoring candidate:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
