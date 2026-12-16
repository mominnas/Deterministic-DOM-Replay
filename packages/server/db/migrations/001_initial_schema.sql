-- 001_initial_schema.sql
-- Initial relational schema for Deterministic DOM Replay & Visual Regression Workbench.

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS builds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  commit_sha TEXT,
  branch TEXT,
  label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_builds_project_created
  ON builds (project_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  build_id UUID REFERENCES builds(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  target_url TEXT NOT NULL,
  viewport_width INTEGER NOT NULL CHECK (viewport_width > 0),
  viewport_height INTEGER NOT NULL CHECK (viewport_height > 0),
  status TEXT NOT NULL DEFAULT 'recording' CHECK (status IN ('recording', 'completed', 'failed')),
  initial_snapshot JSONB,
  event_count INTEGER NOT NULL DEFAULT 0 CHECK (event_count >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_project_build
  ON sessions (project_id, build_id, started_at DESC);

CREATE TABLE IF NOT EXISTS session_event_chunks (
  id BIGSERIAL PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  seq_start INTEGER NOT NULL CHECK (seq_start >= 0),
  seq_end INTEGER NOT NULL CHECK (seq_end >= seq_start),
  events JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, seq_start, seq_end)
);

CREATE INDEX IF NOT EXISTS idx_session_event_chunks_session_seq
  ON session_event_chunks (session_id, seq_start ASC);

CREATE TABLE IF NOT EXISTS checkpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  seq INTEGER NOT NULL CHECK (seq >= 0),
  timestamp_ms DOUBLE PRECISION NOT NULL CHECK (timestamp_ms >= 0),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, name, seq)
);

CREATE INDEX IF NOT EXISTS idx_checkpoints_session_seq
  ON checkpoints (session_id, seq ASC);

CREATE TABLE IF NOT EXISTS diff_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  baseline_session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  candidate_session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  checkpoint_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'passed', 'failed', 'error')),
  mismatch_pixels INTEGER CHECK (mismatch_pixels IS NULL OR mismatch_pixels >= 0),
  total_pixels INTEGER CHECK (total_pixels IS NULL OR total_pixels > 0),
  mismatch_ratio DOUBLE PRECISION CHECK (mismatch_ratio IS NULL OR (mismatch_ratio >= 0 AND mismatch_ratio <= 1)),
  threshold DOUBLE PRECISION NOT NULL DEFAULT 0.01 CHECK (threshold >= 0 AND threshold <= 1),
  baseline_artifact_path TEXT,
  candidate_artifact_path TEXT,
  diff_artifact_path TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_diff_jobs_status_created
  ON diff_jobs (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_diff_jobs_sessions
  ON diff_jobs (baseline_session_id, candidate_session_id);
