-- Add order field to RecordedSession for drag-and-drop reordering
ALTER TABLE "RecordedSession" ADD COLUMN IF NOT EXISTS "order" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS "RecordedSession_order_idx" ON "RecordedSession"("order");
