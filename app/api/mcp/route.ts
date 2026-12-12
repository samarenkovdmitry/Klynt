import { NextRequest, NextResponse } from 'next/server';
import { verifyApiKey } from '@/lib/api-keys';
import { listProjectFacts, getProjectConflicts } from '@/lib/db/queries';
import { supabase } from '@/lib/db/supabase';

// Minimal MCP server over streamable HTTP: agents authenticate with the same
// klynt_... project key as /api/v1/decisions and get tools to read the
// recorded truth — decisions, open conflicts, and one fact's history.
// No SSE: POST-only transport, one JSON-RPC message per request.

const PROTOCOL_VERSION = '2025-06-18';
const SERVER_INFO = { name: 'klynt', version: '0.1.0' };

const TOOLS = [
  {
    name: 'list_decisions',
    description:
      'List recorded project decisions — what the team agreed, each with its state ' +
      '(approved, in_progress, needs_decision, disputed, out_of_scope), evidence and confidence. ' +
      'Check these before implementing a ticket: the task may contradict a decision.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Substring to match against the decision subject' },
        state: { type: 'string', description: 'Filter by state, e.g. approved, disputed, needs_decision' },
        limit: { type: 'number', description: 'Max results (default 50)' },
      },
    },
  },
  {
    name: 'list_conflicts',
    description:
      'Open disagreements between sources — where a ticket, message or design ' +
      'contradicts a recorded decision and nobody has resolved it yet.',
    inputSchema: {
      type: 'object',
      properties: {
        include_resolved: { type: 'boolean', description: 'Also return resolved conflicts (default false)' },
      },
    },
  },
  {
    name: 'get_decision',
    description:
      'Full detail for one decision by subject: state, value, evidence and ' +
      'recent change history (who decided what and when).',
    inputSchema: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Decision subject, e.g. "Guest checkout"' },
      },
      required: ['subject'],
    },
  },
];

function rpcResult(id: any, result: any) {
  return NextResponse.json({ jsonrpc: '2.0', id, result });
}
function rpcError(id: any, code: number, message: string) {
  return NextResponse.json({ jsonrpc: '2.0', id, error: { code, message } });
}
function toolResult(payload: any, isError = false) {
  return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }], ...(isError ? { isError } : {}) };
}

async function callTool(name: string, args: any, projectId: string) {
  switch (name) {
    case 'list_decisions': {
      let facts = await listProjectFacts(projectId);
      if (args?.query) {
        const q = String(args.query).toLowerCase();
        facts = facts.filter((f: any) => (f.subject || '').toLowerCase().includes(q));
      }
      if (args?.state) {
        facts = facts.filter((f: any) => f.current_state === args.state);
      }
      const limit = Math.min(Math.max(args?.limit ?? 50, 1), 200);
      return toolResult({
        count: Math.min(facts.length, limit),
        decisions: facts.slice(0, limit).map((f: any) => ({
          subject: f.subject,
          state: f.current_state,
          value: f.current_value ?? null,
          importance: f.importance,
          confidence: f.confidence,
          evidence: f.evidence_summary ?? null,
          updated_at: f.last_updated_at,
        })),
      });
    }

    case 'list_conflicts': {
      let conflicts = await getProjectConflicts(projectId);
      if (!args?.include_resolved) {
        conflicts = conflicts.filter((c: any) => c.status === 'unresolved');
      }
      return toolResult({
        count: conflicts.length,
        conflicts: conflicts.map((c: any) => ({
          subject: c.subject,
          type: c.conflict_type,
          status: c.status,
          description: c.description,
          resolution: c.resolution ?? null,
          detected_at: c.detected_at,
        })),
      });
    }

    case 'get_decision': {
      const subject = String(args?.subject || '').trim();
      if (!subject) return toolResult({ error: 'subject is required' }, true);
      const { data: fact } = await supabase
        .from('project_facts')
        .select()
        .eq('project_id', projectId)
        .ilike('subject', `%${subject.replace(/[%_]/g, '')}%`)
        .order('last_updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!fact) {
        return toolResult({ found: false, subject });
      }
      const { data: history } = await supabase
        .from('fact_history')
        .select('new_state, previous_state, reason, decided_by_label, decision_source, decided_at')
        .eq('fact_id', fact.id)
        .order('decided_at', { ascending: false })
        .limit(10);
      return toolResult({
        found: true,
        decision: {
          subject: fact.subject,
          state: fact.current_state,
          value: fact.current_value ?? null,
          importance: fact.importance,
          confidence: fact.confidence,
          evidence: fact.evidence_summary ?? null,
          updated_at: fact.last_updated_at,
        },
        history: history || [],
      });
    }

    default:
      return toolResult({ error: `Unknown tool: ${name}` }, true);
  }
}

export async function POST(request: NextRequest) {
  const key = await verifyApiKey(request.headers);
  if (!key) {
    return NextResponse.json({ error: 'Invalid or revoked API key' }, { status: 401 });
  }

  const msg = await request.json().catch(() => null);
  if (!msg || msg.jsonrpc !== '2.0' || !msg.method) {
    return rpcError(msg?.id ?? null, -32600, 'Invalid Request');
  }
  const { id, method, params } = msg;

  if (method.startsWith('notifications/')) {
    return new NextResponse(null, { status: 202 });
  }

  switch (method) {
    case 'initialize':
      return rpcResult(id, {
        protocolVersion: params?.protocolVersion || PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });
    case 'ping':
      return rpcResult(id, {});
    case 'tools/list':
      return rpcResult(id, { tools: TOOLS });
    case 'tools/call': {
      const result = await callTool(params?.name, params?.arguments || {}, key.project_id);
      return rpcResult(id, result);
    }
    default:
      return rpcError(id, -32601, 'Method not found');
  }
}

// Streamable HTTP allows GET for a server→client stream; we don't stream.
export async function GET() {
  return NextResponse.json({ error: 'POST JSON-RPC requests only' }, { status: 405 });
}
