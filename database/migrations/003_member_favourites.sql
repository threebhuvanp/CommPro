-- Migration: Add persistent member_favourites table
-- Safe and idempotent for existing databases.

CREATE TABLE IF NOT EXISTS member_favourites (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    hall_id BIGINT NOT NULL REFERENCES halls(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, hall_id)
);

CREATE INDEX IF NOT EXISTS member_favourites_user_idx
ON member_favourites(user_id, created_at DESC);
