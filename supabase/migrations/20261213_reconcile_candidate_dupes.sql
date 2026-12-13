-- Reconcile candidate_events duplicates before the unique index.
-- For each duplicated (project_id, raw_event_id) keep the earliest row and
-- repoint every FK reference to it, then delete the dupes and create the
-- index the 20261124 migration was meant to add.

with ranked as (
  select id,
         first_value(id) over (
           partition by project_id, raw_event_id order by created_at, id
         ) as keep_id
  from candidate_events
  where raw_event_id is not null
)
update fact_history h
set event_id = r.keep_id
from ranked r
where h.event_id = r.id and r.id <> r.keep_id;

with ranked as (
  select id,
         first_value(id) over (
           partition by project_id, raw_event_id order by created_at, id
         ) as keep_id
  from candidate_events
  where raw_event_id is not null
)
update conflicts c
set new_event_id = r.keep_id
from ranked r
where c.new_event_id = r.id and r.id <> r.keep_id;

with ranked as (
  select id,
         first_value(id) over (
           partition by project_id, raw_event_id order by created_at, id
         ) as keep_id
  from candidate_events
  where raw_event_id is not null
)
update project_facts f
set primary_event_id = r.keep_id
from ranked r
where f.primary_event_id = r.id and r.id <> r.keep_id;

-- impact_recommendations can't be repointed: (project_id, source_event_id,
-- decision_history_id) is unique, so a dupe's recommendation often already
-- exists under the survivor. The candidate is being removed regardless —
-- drop the rows anchored to it.
delete from impact_recommendations i
using (
  select id,
         first_value(id) over (
           partition by project_id, raw_event_id order by created_at, id
         ) as keep_id
  from candidate_events
  where raw_event_id is not null
) r
where i.source_event_id = r.id and r.id <> r.keep_id;

delete from candidate_events a
using (
  select id,
         first_value(id) over (
           partition by project_id, raw_event_id order by created_at, id
         ) as keep_id
  from candidate_events
  where raw_event_id is not null
) r
where a.id = r.id and a.id <> r.keep_id;

create unique index candidate_events_project_raw_event_key
  on candidate_events (project_id, raw_event_id)
  where raw_event_id is not null;
