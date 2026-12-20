require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const PID = 'f5cb1462-18b2-4673-ad1f-bea32353562d';
(async () => {
  const { data: ev } = await s.from('raw_events').select('*').eq('project_id', PID).order('created_at', { ascending: false });
  console.log('RAW', ev?.length); console.log(JSON.stringify(ev?.[0], null, 1).slice(0, 2200));
  const { data: c } = await s.from('conflicts').select('*').eq('project_id', PID);
  console.log('CONFLICTS', c?.length); console.log(JSON.stringify(c?.[0], null, 1).slice(0, 1600));
  const { data: cand } = await s.from('candidate_events').select('*').eq('project_id', PID);
  console.log('CANDIDATES', cand?.length); console.log(JSON.stringify(cand?.[0], null, 1).slice(0, 1600));
  const { data: f } = await s.from('facts').select('id,subject,current_state,primary_event_id').eq('project_id', PID);
  console.log('FACTS', f?.length); console.log(JSON.stringify(f?.[0]));
})();
