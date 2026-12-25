-- ══════════════════════════════════════════════════════════════
--  Migration: add columns that sql/schema.sql defines but the
--  live database is missing (confirmed via REST 42703 errors on
--  2026-08-03: users_profile.play_session, users_profile.is_banned,
--  test_results.play_session, user_progress.play_session).
--
--  Safe to run multiple times — every statement is idempotent.
--  Run this once in Supabase Dashboard → SQL Editor.
-- ══════════════════════════════════════════════════════════════

ALTER TABLE users_profile
  ADD COLUMN IF NOT EXISTS play_session SMALLINT DEFAULT 1,
  ADD COLUMN IF NOT EXISTS is_banned    BOOLEAN DEFAULT FALSE;

ALTER TABLE test_results
  ADD COLUMN IF NOT EXISTS play_session SMALLINT DEFAULT 1;

ALTER TABLE user_progress
  ADD COLUMN IF NOT EXISTS play_session SMALLINT DEFAULT 1;

-- Backfill: make sure existing rows have a real value, not NULL
-- (DEFAULT only applies to new rows, not rows that existed before the column was added)
UPDATE users_profile SET play_session = 1 WHERE play_session IS NULL;
UPDATE users_profile SET is_banned = FALSE WHERE is_banned IS NULL;
UPDATE test_results  SET play_session = 1 WHERE play_session IS NULL;
UPDATE user_progress SET play_session = 1 WHERE play_session IS NULL;
