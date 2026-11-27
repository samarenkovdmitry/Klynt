// Offline check of the decision-state rules (no DB required):
//   1. A `request` is always a proposal — never mutates a fact, regardless of confidence.
//   2. A matching request adds nothing.
//   3. A scoped request conflicting with the settled scope is flagged.
//   4. A `decision`/`approval` produces no conflict — it supersedes the fact.
//   5. Discussions/questions never block.
// Run: npx tsx scripts/verify-conflict-rules.ts
import { detectConflicts, ConflictEventInput } from '../lib/ai/event-processor';

const fact = (over: Record<string, any> = {}) => ({
  id: 'fact-1',
  subject: 'Dark mode',
  current_state: 'approved',
  current_value: { scope: 'web' },
  ...over,
});

const ev = (over: Partial<ConflictEventInput>): ConflictEventInput => ({
  id: 'evt-1',
  subject: 'Dark mode',
  event_type: 'request',
  confidence: 0.95,
  ...over,
});

async function main() {
  let failed = 0;
  const check = (name: string, ok: boolean, detail?: string) => {
    console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
    if (!ok) failed++;
  };

  let c = await detectConflicts(ev({ action: 'remove' }), fact());
  check('request@0.95 flags a proposal', c.length === 1 && c[0].conflict_type === 'state_change' && c[0].previous_fact_id === 'fact-1');

  c = await detectConflicts(ev({ action: 'remove', confidence: 0.68 }), fact());
  check('request@0.68 also flags a proposal', c.length === 1, 'same rule at any confidence');

  c = await detectConflicts(ev({ action: 'remove' }), null);
  check('request with no fact flags a proposal', c.length === 1 && c[0].previous_fact_id === null);

  c = await detectConflicts(ev({ action: 'approve' }), fact());
  check('request matching current state adds nothing', c.length === 0);

  c = await detectConflicts(ev({ action: 'approve', scope: 'mobile only' }), fact());
  check('request with different scope flags', c.length === 1 && c[0].description.includes('mobile only'));

  c = await detectConflicts(ev({ event_type: 'decision', action: 'remove' }), fact());
  check('decision supersedes — no conflict', c.length === 0, 'fact update + auto-resolve happen in applyCandidateToFacts');

  c = await detectConflicts(ev({ event_type: 'approval', action: 'approve', scope: 'mobile only' }), fact());
  check('approval with new scope supersedes — no conflict', c.length === 0);

  c = await detectConflicts(ev({ event_type: 'discussion', action: 'remove' }), fact());
  check('discussion never flags', c.length === 0);

  c = await detectConflicts(ev({ event_type: 'question', action: 'remove' }), fact());
  check('question never flags', c.length === 0);

  console.log(failed === 0 ? '\nAll rules verified.' : `\n${failed} check(s) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
