import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser, unauthorizedResponse } from '@/lib/api-auth';
import { getProject, getCandidateEvent, updateCandidateEventStatus } from '@/lib/db/queries';

// POST /api/candidates/[id]/reject — "the model read this wrong": a human
// dismisses a pending interpretation so it never becomes a fact. The click
// is recorded with attribution just like a confirmation.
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

    await updateCandidateEventStatus(candidate.id, 'rejected', { id: user.id, label: user.email });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error rejecting candidate:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
