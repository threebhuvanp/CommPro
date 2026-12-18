-- Migration: Expand halls table with hall_type, facilities, image_url, and hourly_rate
-- Safe and idempotent for existing databases.

ALTER TABLE halls
    ADD COLUMN IF NOT EXISTS hall_type VARCHAR(80) NOT NULL DEFAULT 'Multipurpose hall',
    ADD COLUMN IF NOT EXISTS facilities TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
    ADD COLUMN IF NOT EXISTS image_url TEXT,
    ADD COLUMN IF NOT EXISTS hourly_rate INTEGER;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'valid_hourly_rate'
    ) THEN
        ALTER TABLE halls
        ADD CONSTRAINT valid_hourly_rate CHECK (hourly_rate IS NULL OR hourly_rate >= 0);
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS halls_name_unique
ON halls (LOWER(name));
