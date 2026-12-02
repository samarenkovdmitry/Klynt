-- Attribution for decisions made in Klynt and server-side read state.
-- Existing project_members/authors describe people in imported sources; these
-- columns identify the app user who accepted, kept, confirmed or reverted a
-- decision in the product.
ALTER TABLE fact_history
  ADD COLUMN IF NOT EXISTS decided_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS decided_by_label TEXT,
  ADD COLUMN IF NOT EXISTS decision_source TEXT NOT NULL DEFAULT 'source';

ALTER TABLE conflicts
  ADD COLUMN IF NOT EXISTS resolved_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resolved_by_label TEXT,
  ADD COLUMN IF NOT EXISTS resolution_source TEXT;

ALTER TABLE candidate_events
  ADD COLUMN IF NOT EXISTS confirmed_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS confirmed_by_label TEXT;

CREATE INDEX IF NOT EXISTS idx_fact_history_decided_by_user
  ON fact_history(decided_by_user_id);
CREATE INDEX IF NOT EXISTS idx_conflicts_resolved_by_user
  ON conflicts(resolved_by_user_id);
CREATE INDEX IF NOT EXISTS idx_candidate_events_confirmed_by_user
  ON candidate_events(confirmed_by_user_id);

-- Unlike project_users, this also works for the project owner, who may not
-- have a membership row. last_read_at drives "new since your last read";
-- last_visited_at is observational only and must not mark content read.
CREATE TABLE IF NOT EXISTS project_user_state (
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_visited_at TIMESTAMPTZ,
  last_read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (project_id, user_id)
);

ALTER TABLE public.project_user_state ENABLE ROW LEVEL SECURITY;

ALTER TABLE candidate_events
  ADD COLUMN IF NOT EXISTS scope TEXT,
  ADD COLUMN IF NOT EXISTS decision_summary TEXT;
