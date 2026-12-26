-- Batch A: Additive nullable password_hash column for Email + Password authentication.
-- Existing Google OAuth users keep password_hash = NULL.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_hash" TEXT;
