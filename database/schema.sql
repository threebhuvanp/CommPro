
-- HallBook Database Schema
-- PostgreSQL 17

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. User roles
CREATE TYPE user_role AS ENUM ('member', 'admin');

-- 2. Booking statuses
CREATE TYPE booking_status AS ENUM (
    'pending',
    'approved',
    'rejected',
    'cancelled'
);

-- 3. Users
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    phone VARCHAR(20),
    role user_role NOT NULL DEFAULT 'member',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_name CHECK (length(trim(full_name)) >= 2)
);

CREATE UNIQUE INDEX users_email_unique
ON users (LOWER(email));

-- 4. Community halls
CREATE TABLE halls (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    location TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_capacity CHECK (capacity > 0)
);

-- 5. Booking requests
CREATE TABLE bookings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL REFERENCES users(id),
    hall_id BIGINT NOT NULL REFERENCES halls(id),

    event_name VARCHAR(150) NOT NULL,
    event_description TEXT,

    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    attendees INTEGER NOT NULL,

    status booking_status NOT NULL DEFAULT 'pending',

    admin_notes TEXT,
    reviewed_by BIGINT REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_booking_time
        CHECK (start_time < end_time),

    CONSTRAINT valid_attendees
        CHECK (attendees > 0)
);

-- Prevent overlapping APPROVED bookings
-- for the same hall.

ALTER TABLE bookings
ADD CONSTRAINT no_overlapping_approved_bookings
EXCLUDE USING gist (
    hall_id WITH =,
    tsrange(
        (booking_date + start_time)::TIMESTAMP,
        (booking_date + end_time)::TIMESTAMP,
        '[)'
    ) WITH &&
)
WHERE (status = 'approved');

-- 6. Hall maintenance / unavailable periods
CREATE TABLE hall_blocks (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    hall_id BIGINT NOT NULL REFERENCES halls(id),

    block_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    reason TEXT NOT NULL,

    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_block_time
        CHECK (start_time < end_time)
);

-- 7. Administrative audit logs
CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    actor_id BIGINT REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id BIGINT,

    details JSONB DEFAULT '{}'::JSONB,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Useful indexes
CREATE INDEX bookings_user_idx
ON bookings(user_id);

CREATE INDEX bookings_hall_date_idx
ON bookings(hall_id, booking_date);

CREATE INDEX bookings_status_idx
ON bookings(status);

CREATE INDEX hall_blocks_date_idx
ON hall_blocks(hall_id, block_date);

CREATE INDEX audit_logs_created_idx
ON audit_logs(created_at DESC);

-- Initial demo hall
INSERT INTO halls (name, location, capacity, description)
VALUES (
    'Community Main Hall',
    'Community Centre, Main Building',
    250,
    'Main multipurpose community hall suitable for gatherings, celebrations and meetings.'
);
