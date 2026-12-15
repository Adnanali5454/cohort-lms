-- Add answers column to Feedback table
ALTER TABLE "Feedback" ADD COLUMN IF NOT EXISTS "answers" JSONB;
