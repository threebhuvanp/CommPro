
# HallBook - Project Instructions

## Project
A Community Hall Booking and Management System
for a college societal/community project.

## Technology Stack
- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL 17
- Database driver: node-postgres (pg)
- Authentication: JWT
- Password hashing: bcryptjs
- Validation: Zod
- Containerization: Docker Compose
- Styling: Tailwind CSS

## Architecture
- client/ contains the frontend.
- server/ contains the backend API.
- database/ contains SQL schema and seed files.
- Use REST APIs.
- Keep frontend and backend separate.
- Use environment variables for secrets.
- Never commit .env files.

## Database
Existing tables:
- users
- halls
- bookings
- hall_blocks
- audit_logs

Read database/schema.sql before modifying database structures.

Preserve existing data and constraints.

## Important Business Rules
- Users can register and log in.
- Members can submit booking requests.
- Admins can approve or reject requests.
- Only approved bookings reserve a hall.
- Prevent overlapping approved bookings.
- Prevent bookings during maintenance blocks.
- Enforce authorization on the backend.
- Never trust frontend validation alone.

## Development Rules
- Write clean, modular TypeScript.
- Avoid unnecessary dependencies.
- Validate API inputs.
- Use parameterized SQL queries.
- Handle errors properly.
- Never hardcode credentials.
- Test important workflows.
- Do not overwrite existing working files without inspecting them first.

## Priority
Build a functional MVP suitable for a live college demonstration.
Prioritize correctness and reliability over unnecessary features.

