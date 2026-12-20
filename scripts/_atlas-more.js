require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const PID = 'f5cb1462-18b2-4673-ad1f-bea32353562d';
const OWNER = '1d6f3c45-eb9d-498e-a56c-124e1dd3080b';
const now = new Date('2026-12-15T10:30:00Z');
const meta = (a, id) => ({
  demo: true, team_id: 'TDEMO', channel_id: 'CATLAS', channel_name: 'atlas-checkout',
  message_id: id, author: { name: a, avatar_url: `/avatars/${a.toLowerCase()}.jpg` },
});
const events = [
  // fresh (after read cutoff 09:00 today)
  { seid: 'atlas_7',  author: 'Maya', ts: '2026-12-15T09:20:00Z', content: "Let's add a progress indicator to the checkout steps so people see where they are.", subject: 'step progress indicator', action: 'add', state: 'approved', reason: 'Progress indicator added to reduce abandonment anxiety.' },
  { seid: 'atlas_8',  author: 'John', ts: '2026-12-15T09:45:00Z', content: 'Free shipping threshold is set at $50 — confirmed with ops.', subject: 'free shipping threshold', action: 'add', state: 'approved', reason: 'Free shipping over $50 confirmed with ops.' },
  { seid: 'atlas_9',  author: 'Sara', ts: '2026-12-15T10:05:00Z', content: 'Payment error messages are too technical, I rewrote them in plain language.', subject: 'payment error copy', action: 'modify', state: 'approved', reason: 'Plain-language payment errors chosen over technical codes.' },
  { seid: 'atlas_10', author: 'Maya', ts: '2026-12-15T10:15:00Z', content: 'Order summary should be collapsible on mobile — it pushes the form too far down.', subject: 'mobile order summary', action: 'modify', state: 'approved', reason: 'Collapsible order summary on mobile to keep the form in view.' },
  // earlier (already seen — will render muted under "Earlier")
  { seid: 'atlas_11', author: 'John', ts: '2026-12-13T11:00:00Z', content: 'Cart page needs quantity steppers, not a text field.', subject: 'cart quantity steppers', action: 'add', state: 'approved', reason: 'Quantity steppers approved over text input.' },
  { seid: 'atlas_12', author: 'Sara', ts: '2026-12-13T09:00:00Z', content: 'Approved the logo placement in the checkout header.', subject: 'checkout header logo', action: 'approve', state: 'approved', reason: 'Logo placement in checkout header approved.' },
  { seid: 'atlas_13', author: 'Maya', ts: '2026-12-14T15:00:00Z', content: 'Shipping address autocomplete — let’s use the standard provider.', subject: 'address autocomplete', action: 'add', state: 'approved', reason: 'Standard address autocomplete provider chosen.' },
  // pending candidate (needs clarification)
  { seid: 'atlas_14', author: 'John', ts: '2026-12-15T10:22:00Z', content: 'Should we show trust badges near the pay button?', subject: 'trust badges', action: 'add', pending: true, reason: 'Message proposes trust badges but lacks explicit confirmation.' },
  // conflict events: proposals that clash with existing facts
  { seid: 'atlas_15', author: 'Sara', ts: '2026-12-15T10:10:00Z', content: 'Maybe limit express checkout to returning customers only — new users need to see the full flow.', subject: 'express checkout button', action: 'modify', conflict: 'scope_change', reason: 'Proposal narrows express checkout to returning customers.', conflictDesc: 'Express checkout was approved for all users. Sara now proposes limiting it to returning customers.' },
  { seid: 'atlas_16', author: 'John', ts: '2026-12-15T10:18:00Z', content: 'Should validation errors also use inline icons? Right now it’s text only.', subject: 'validation copy', action: 'modify', conflict: 'scope_change', reason: 'Proposal extends validation copy with inline icons.', conflictDesc: 'Validation copy was approved as text-only. John proposes adding inline icons.' },
];
(async () => {
  const { data: facts } = await s.from('project_facts').select('id,subject').eq('project_id', PID);
  const factBySubject = Object.fromEntries((facts || []).map(f => [f.subject, f.id]));
  for (const e of events) {
    const { data: raw, error } = await s.from('raw_events').insert({
      project_id: PID, source: 'slack', source_event_id: e.seid, event_type: 'message',
      author_id: e.author, timestamp: e.ts, content: e.content,
      metadata: meta(e.author, e.seid), processed_at: e.ts,
    }).select().single();
    if (error) { console.log('raw err', e.seid, error.message); continue; }
    const { data: cand, error: cErr } = await s.from('candidate_events').insert({
      raw_event_id: raw.id, project_id: PID, event_type: 'decision', subject: e.subject,
      action: e.action, confidence: 0.9, importance: 'medium', reason: e.reason,
      related_entities: [e.subject], status: e.pending ? 'pending' : 'confirmed',
    }).select().single();
    if (cErr) { console.log('cand err', e.seid, cErr.message); continue; }
    if (e.conflict) {
      const prevFact = factBySubject[e.subject];
      if (!prevFact) { console.log('no prev fact for', e.subject); continue; }
      await s.from('conflicts').insert({
        project_id: PID, subject: e.subject, conflict_type: e.conflict,
        previous_fact_id: prevFact, new_event_id: cand.id, status: 'unresolved',
        description: e.conflictDesc, detected_at: e.ts,
      });
      console.log('conflict', e.subject);
      continue;
    }
    if (e.pending) { console.log('pending', e.subject); continue; }
    const { data: fact } = await s.from('project_facts').insert({
      project_id: PID, subject: e.subject, subject_type: 'design_component',
      fact_type: 'state', current_state: e.state, confidence: 0.9, importance: 'medium',
      last_updated_at: e.ts, primary_event_id: cand.id,
    }).select().single();
    await s.from('fact_history').insert({
      fact_id: fact.id, project_id: PID, previous_state: null, new_state: e.state,
      event_id: cand.id, decided_at: e.ts, confidence: 0.9, reason: e.reason,
      decided_by_label: e.author, decision_source: 'slack', evidence: [],
    });
    console.log('ok', e.subject);
  }
  await s.from('project_user_state').update({ last_read_at: '2026-12-15T09:00:00Z' }).eq('project_id', PID).eq('user_id', OWNER);
  console.log('read cutoff set');
})();
