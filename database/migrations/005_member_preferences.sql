-- Migration: Add persistent notification preferences on users
-- Safe and idempotent for existing databases.

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS notify_booking_updates BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS notify_cancellation_updates BOOLEAN NOT NULL DEFAULT TRUE;
