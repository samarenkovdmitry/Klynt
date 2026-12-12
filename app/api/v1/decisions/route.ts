import { NextRequest, NextResponse } from 'next/server';
import { getProject, listProjectFacts, getProjectConflicts } from '@/lib/db/queries';
import { verifyApiKey } from '@/lib/api-keys';

// Agent-facing read API: current project truth.
//   GET /api/v1/decisions
//   Authorization: Bearer klynt_...   (or ?project=slug overrides the key's project)
//
// Returns the agreed/current state of every decision plus open conflicts —
// exactly what an agent needs before touching a shared codebase.

export async function GET(request: NextRequest) {
  try {
    const key = await verifyApiKey(request.headers);
    if (!key) {
      return NextResponse.json({ error: 'Invalid or revoked API key' }, { status: 401 });
    }

    const project = await getProject(key.project_id);
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const [facts, conflicts] = await Promise.all([
      listProjectFacts(key.project_id),
      getProjectConflicts(key.project_id),
    ]);

    const openConflicts = conflicts.filter((c) => c.status === 'unresolved');

    return NextResponse.json({
      project: { id: project.id, name: project.name },
      facts: facts.map((f) => ({
        subject: f.subject,
        subject_type: f.subject_type,
        fact_type: f.fact_type,
        state: f.current_state,
        value: f.current_value ?? null,
        importance: f.importance,
        confidence: f.confidence,
        evidence: f.evidence_summary ?? null,
        updated_at: f.last_updated_at,
      })),
      conflicts: openConflicts.map((c) => ({
        subject: c.subject,
        type: c.conflict_type,
        description: c.description,
        detected_at: c.detected_at,
      })),
    });
  } catch (error) {
    console.error('Error in GET /api/v1/decisions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
