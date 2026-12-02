-- Soft-delete for projects: DELETE marks deleted_at instead of removing the row,
-- so a just-deleted project can be restored from the undo toast.
ALTER TABLE projects ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_projects_active_owner
  ON projects (owner_id)
  WHERE deleted_at IS NULL;
