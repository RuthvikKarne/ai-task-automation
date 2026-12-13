ALTER TABLE task ADD COLUMN IF NOT EXISTS estimated_hours INTEGER NOT NULL DEFAULT 1;
ALTER TABLE task ADD COLUMN IF NOT EXISTS due_date DATE;

ALTER TABLE users ALTER COLUMN skills TYPE VARCHAR(1000);
ALTER TABLE task ALTER COLUMN description TYPE VARCHAR(4000);
ALTER TABLE task ALTER COLUMN required_skills TYPE VARCHAR(500);

UPDATE users SET role = 'TEAM_MEMBER' WHERE role IS NULL;
ALTER TABLE users ALTER COLUMN role SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_task_assigned_user_status ON task (assigned_user_id, status);
CREATE INDEX IF NOT EXISTS idx_activity_timestamp ON activity (timestamp);
