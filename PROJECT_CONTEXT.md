
# HallBook - Project Context

## Project
Community Hall Booking and Management System.
College Societal / Community Project.

## Team
Threebhuvan, Madhulika, Manyavi.

## Technology
- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL 17
- Driver: node-postgres
- Authentication: JWT
- Password hashing: bcryptjs
- Validation: Zod
- Containers: Docker Compose

## Current Environment
Development machine: Nidavellir
OS: Windows
Database container: hallbook-db
Database name: hallbook
Database user: hallbook_admin
Database port: 5432

Backend URL: http://localhost:3000

## Existing Database Tables
- users
- halls
- bookings
- hall_blocks
- audit_logs

Database schema is in database/schema.sql.

## Completed Work
- PostgreSQL running in Docker.
- Database schema created.
- Initial Community Main Hall seeded.
- Express API operational.
- GET /api/health working.
- GET /api/halls working.
- Zod validation implemented.
- Centralized error handling implemented.
- TypeScript build successful.

## Current API
GET /api/health
GET /api/halls

## Current Next Task
Implement authentication:
- Member registration
- Login
- Password hashing
- JWT authentication
- Role-based authorization
- GET /api/auth/me

Roles:
- member
- admin

Public registration must always create member accounts.
Admin accounts must be seeded securely.

## Business Rules
- Members submit booking requests.
- Administrators approve or reject requests.
- Approved bookings cannot overlap.
- Maintenance blocks prevent booking.
- Backend enforces authorization.
- Database constraints protect booking integrity.

## Important Instructions
- Inspect existing code before editing.
- Preserve working functionality.
- Never overwrite the database schema unnecessarily.
- Use parameterized SQL.
- Never expose password hashes.
- Never commit .env files.
- Test every feature before declaring it complete.
- Prioritize a working MVP for Saturday.

