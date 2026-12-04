-- Project API keys — read-only access for agents/bots (e.g. GET /api/v1/decisions).
-- Keys are shown once at creation; only the sha256 hash is stored.

CREATE TABLE IF NOT EXISTS project_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default',
  key_hash TEXT NOT NULL UNIQUE,
  key_prefix TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  revoked_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS project_api_keys_project_idx ON project_api_keys(project_id);

-- Service role bypasses RLS; keep anon/authenticated locked out like the rest.
ALTER TABLE public.project_api_keys ENABLE ROW LEVEL SECURITY;
