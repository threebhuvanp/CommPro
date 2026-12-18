import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { env } from "../src/config";
import { pool } from "../src/db/pool";

let server: Server;
let baseUrl: string;

let memberAToken = "";
let memberAId = 0;
let memberAEmail = "";
let memberBToken = "";
let memberBId = 0;
let adminToken = "";
let adminId = 0;
let inactiveHallId = 0;

const createdBookingIds: number[] = [];
const createdBlockIds: number[] = [];

function getFutureDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const testDate = getFutureDate(14);

async function registerMember(email: string, fullName: string) {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName,
      email,
      password: "Password123!",
      phone: "9876543210",
    }),
  });
  assert.equal(res.status, 201);
  const payload = (await res.json()) as {
    token: string;
    user: { id: number; role: string; password_hash?: string };
  };
  assert.equal(payload.user.role, "member");
  assert.equal("password_hash" in payload.user, false);
  return payload;
}

before(async () => {
  const app = createApp();
  server = app.listen(0);
  const address = server.address();
  assert.ok(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;

  const suffix = Date.now();
  memberAEmail = `member-a-${suffix}@example.com`;
  const memberA = await registerMember(memberAEmail, "Member A");
  memberAToken = memberA.token;
  memberAId = memberA.user.id;

  const memberB = await registerMember(`member-b-${suffix}@example.com`, "Member B");
  memberBToken = memberB.token;
  memberBId = memberB.user.id;

  const adminEmail = `admin-${suffix}@example.com`;
  const adminHash = await bcrypt.hash("AdminPass123!", 10);
  const adminInsert = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     RETURNING id`,
    ["Test Admin", adminEmail, adminHash],
  );
  adminId = Number(adminInsert.rows[0].id);

  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail, password: "AdminPass123!" }),
  });
  assert.equal(adminLogin.status, 200);
  const adminBody = (await adminLogin.json()) as { token: string };
  adminToken = adminBody.token;

  const hallInsert = await pool.query(
    `INSERT INTO halls (name, location, capacity, is_active)
     VALUES ($1, $2, 100, FALSE)
     RETURNING id`,
    [`Inactive Hall ${suffix}`, "Annex"],
  );
  inactiveHallId = Number(hallInsert.rows[0].id);
});

after(async () => {
  if (createdBookingIds.length > 0) {
    await pool.query(
      `DELETE FROM audit_logs WHERE entity_type = 'booking' AND entity_id = ANY($1::bigint[])`,
      [createdBookingIds],
    );
    await pool.query(`DELETE FROM bookings WHERE id = ANY($1::bigint[])`, [
      createdBookingIds,
    ]);
  }
  if (createdBlockIds.length > 0) {
    await pool.query(
      `DELETE FROM audit_logs WHERE entity_type = 'hall_block' AND entity_id = ANY($1::bigint[])`,
      [createdBlockIds],
    );
    await pool.query(`DELETE FROM hall_blocks WHERE id = ANY($1::bigint[])`, [
      createdBlockIds,
    ]);
  }
  if (inactiveHallId > 0) {
    await pool.query(`DELETE FROM halls WHERE id = $1`, [inactiveHallId]);
  }
  const userIds = [memberAId, memberBId, adminId].filter((id) => id > 0);
  if (userIds.length > 0) {
    await pool.query(`DELETE FROM users WHERE id = ANY($1::bigint[])`, [userIds]);
  }
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await pool.end();
});

test("Authorization guards for booking and admin endpoints", async () => {
  const unauthMy = await fetch(`${baseUrl}/api/bookings/my`);
  assert.equal(unauthMy.status, 401);

  const unauthAdmin = await fetch(`${baseUrl}/api/admin/bookings`);
  assert.equal(unauthAdmin.status, 401);

  const memberAdminBookings = await fetch(`${baseUrl}/api/admin/bookings`, {
    headers: { Authorization: `Bearer ${memberAToken}` },
  });
  assert.equal(memberAdminBookings.status, 403);

  const memberAdminBlocks = await fetch(`${baseUrl}/api/admin/blocks`, {
    headers: { Authorization: `Bearer ${memberAToken}` },
  });
  assert.equal(memberAdminBlocks.status, 403);

  const adminCreateBooking = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Admin Event",
      bookingDate: testDate,
      startTime: "09:00",
      endTime: "10:00",
      attendees: 10,
    }),
  });
  assert.equal(adminCreateBooking.status, 403);
});

test("Booking validation: past date, invalid time range, capacity, inactive hall", async () => {
  const pastDateRes = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Past Event",
      bookingDate: "2020-01-01",
      startTime: "10:00",
      endTime: "12:00",
      attendees: 20,
    }),
  });
  assert.equal(pastDateRes.status, 400);

  const badTimeRes = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Bad Time",
      bookingDate: testDate,
      startTime: "14:00",
      endTime: "12:00",
      attendees: 20,
    }),
  });
  assert.equal(badTimeRes.status, 400);

  const overCapacityRes = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Too Crowded",
      bookingDate: testDate,
      startTime: "10:00",
      endTime: "12:00",
      attendees: 300,
    }),
  });
  assert.equal(overCapacityRes.status, 400);

  const inactiveHallRes = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({
      hallId: inactiveHallId,
      eventName: "Closed Hall Event",
      bookingDate: testDate,
      startTime: "10:00",
      endTime: "12:00",
      attendees: 10,
    }),
  });
  assert.equal(inactiveHallRes.status, 400);
});

test("Full booking approval, exclusion conflict, rejection, and audit_logs lifecycle", async () => {
  // Member A creates pending booking 1 (10:00 - 12:00)
  const create1 = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Tech Symposium",
      eventDescription: "Annual seminar",
      bookingDate: testDate,
      startTime: "10:00",
      endTime: "12:00",
      attendees: 120,
    }),
  });
  assert.equal(create1.status, 201);
  const b1 = ((await create1.json()) as { booking: { id: number; status: string } }).booking;
  assert.equal(b1.status, "pending");
  createdBookingIds.push(b1.id);

  // Member B creates overlapping pending booking 2 (11:00 - 13:00) — allowed because pending does not reserve
  const create2 = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberBToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Cultural Meet",
      bookingDate: testDate,
      startTime: "11:00",
      endTime: "13:00",
      attendees: 80,
    }),
  });
  assert.equal(create2.status, 201);
  const b2 = ((await create2.json()) as { booking: { id: number; status: string } }).booking;
  createdBookingIds.push(b2.id);

  // Member A only sees Member A's bookings
  const myRes = await fetch(`${baseUrl}/api/bookings/my`, {
    headers: { Authorization: `Bearer ${memberAToken}` },
  });
  assert.equal(myRes.status, 200);
  const myBody = (await myRes.json()) as { bookings: { id: number; userId: number }[] };
  assert.ok(myBody.bookings.some((b) => b.id === b1.id));
  assert.equal(
    myBody.bookings.some((b) => b.id === b2.id),
    false,
  );

  // Availability before approval has no unavailable slots for testDate
  const availBefore = await fetch(
    `${baseUrl}/api/bookings/availability?hall_id=1&date=${testDate}`,
    { headers: { Authorization: `Bearer ${memberAToken}` } },
  );
  assert.equal(availBefore.status, 200);
  const availBeforeBody = (await availBefore.json()) as { unavailableSlots: unknown[] };
  assert.equal(availBeforeBody.unavailableSlots.length, 0);

  // Admin approves booking 1
  const approve1 = await fetch(`${baseUrl}/api/admin/bookings/${b1.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved", adminNotes: "Approved for seminar" }),
  });
  assert.equal(approve1.status, 200);
  const approve1Body = (await approve1.json()) as {
    booking: { status: string; reviewedBy: number; adminNotes: string };
  };
  assert.equal(approve1Body.booking.status, "approved");
  assert.equal(approve1Body.booking.reviewedBy, adminId);

  // Availability now shows 10:00:00 - 12:00:00 as booked
  const availAfter = await fetch(
    `${baseUrl}/api/bookings/availability?hall_id=1&date=${testDate}`,
    { headers: { Authorization: `Bearer ${memberAToken}` } },
  );
  assert.equal(availAfter.status, 200);
  const availAfterBody = (await availAfter.json()) as {
    unavailableSlots: { type: string; startTime: string; endTime: string }[];
  };
  assert.equal(availAfterBody.unavailableSlots.length, 1);
  assert.equal(availAfterBody.unavailableSlots[0]?.type, "booking");

  // Admin cannot approve overlapping booking 2 (PostgreSQL exclusion constraint 23P01 -> 409)
  const approve2 = await fetch(`${baseUrl}/api/admin/bookings/${b2.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved" }),
  });
  assert.equal(approve2.status, 409);

  // New booking overlapping approved booking 1 is rejected at creation (409)
  const overlapCreate = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberBToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Overlapping Event",
      bookingDate: testDate,
      startTime: "10:30",
      endTime: "11:30",
      attendees: 30,
    }),
  });
  assert.equal(overlapCreate.status, 409);

  // Admin rejects booking 2
  const reject2 = await fetch(`${baseUrl}/api/admin/bookings/${b2.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "rejected", adminNotes: "Slot already booked" }),
  });
  assert.equal(reject2.status, 200);

  // Unauthorized status transition: cannot re-approve a rejected booking (409)
  const reApprove2 = await fetch(`${baseUrl}/api/admin/bookings/${b2.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved" }),
  });
  assert.equal(reApprove2.status, 409);

  // Verify audit_logs recorded approval and rejection
  const auditRes = await pool.query(
    `SELECT action, entity_id FROM audit_logs
     WHERE entity_type = 'booking' AND entity_id = ANY($1::bigint[])
     ORDER BY id ASC`,
    [[b1.id, b2.id]],
  );
  assert.equal(auditRes.rows.length, 2);
  assert.equal(auditRes.rows[0].action, "booking.approved");
  assert.equal(auditRes.rows[1].action, "booking.rejected");
});

test("Maintenance blocks prevent new bookings and prevent approval of conflicting pending bookings", async () => {
  // Member A creates pending booking 3 (15:00 - 17:00)
  const create3 = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Evening Workshop",
      bookingDate: testDate,
      startTime: "15:00",
      endTime: "17:00",
      attendees: 50,
    }),
  });
  assert.equal(create3.status, 201);
  const b3 = ((await create3.json()) as { booking: { id: number } }).booking;
  createdBookingIds.push(b3.id);

  // Admin creates maintenance block (16:00 - 18:00)
  const createBlock = await fetch(`${baseUrl}/api/admin/blocks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      blockDate: testDate,
      startTime: "16:00",
      endTime: "18:00",
      reason: "Electrical inspection",
    }),
  });
  assert.equal(createBlock.status, 201);
  const block = ((await createBlock.json()) as { block: { id: number } }).block;
  createdBlockIds.push(block.id);

  // GET /api/admin/blocks lists it
  const listBlocks = await fetch(`${baseUrl}/api/admin/blocks?hall_id=1&date=${testDate}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(listBlocks.status, 200);
  const listBlocksBody = (await listBlocks.json()) as { blocks: { id: number }[] };
  assert.ok(listBlocksBody.blocks.some((item) => item.id === block.id));

  // New booking during maintenance block is rejected (409)
  const blockedCreate = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberBToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Blocked Event",
      bookingDate: testDate,
      startTime: "16:30",
      endTime: "17:30",
      attendees: 40,
    }),
  });
  assert.equal(blockedCreate.status, 409);

  // Admin cannot approve pending booking 3 that overlaps maintenance block (409)
  const approveBlocked = await fetch(`${baseUrl}/api/admin/bookings/${b3.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved" }),
  });
  assert.equal(approveBlocked.status, 409);

  // Verify audit_logs recorded hall_block.created
  const auditRes = await pool.query(
    `SELECT action FROM audit_logs WHERE entity_type = 'hall_block' AND entity_id = $1`,
    [block.id],
  );
  assert.equal(auditRes.rows.length, 1);
  assert.equal(auditRes.rows[0].action, "hall_block.created");
});

test("Registration, login, and token validation reject unsafe credentials", async () => {
  const validLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: memberAEmail, password: "Password123!" }),
  });
  assert.equal(validLogin.status, 200);
  const validLoginBody = (await validLogin.json()) as {
    user: { role: string; password_hash?: string };
  };
  assert.equal(validLoginBody.user.role, "member");
  assert.equal("password_hash" in validLoginBody.user, false);

  const duplicate = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "Duplicate Member",
      email: memberAEmail,
      password: "Password123!",
    }),
  });
  assert.equal(duplicate.status, 409);

  const badPassword = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: memberAEmail, password: "WrongPassword123!" }),
  });
  assert.equal(badPassword.status, 401);

  const invalidToken = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: "Bearer not-a-jwt" },
  });
  assert.equal(invalidToken.status, 401);

  const expiredToken = jwt.sign(
    { email: memberAEmail, role: "member" },
    env.JWT_SECRET,
    { algorithm: "HS256", subject: String(memberAId), expiresIn: -1 },
  );
  const expired = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${expiredToken}` },
  });
  assert.equal(expired.status, 401);
});

test("Admin booking deletion is protected and audit logged for approved bookings", async () => {
  const created = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({
      hallId: 1,
      eventName: "Delete workflow verification",
      bookingDate: getFutureDate(30),
      startTime: "08:00",
      endTime: "09:00",
      attendees: 10,
    }),
  });
  assert.equal(created.status, 201);
  const bookingId = ((await created.json()) as { booking: { id: number } }).booking.id;
  createdBookingIds.push(bookingId);

  const approved = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved" }),
  });
  assert.equal(approved.status, 200);

  const memberDelete = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${memberAToken}` },
  });
  assert.equal(memberDelete.status, 403);

  const deleted = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(deleted.status, 200);
  assert.equal((await pool.query(`SELECT id FROM bookings WHERE id = $1`, [bookingId])).rowCount, 0);

  const audit = await pool.query(
    `SELECT action, details->>'previousStatus' AS previous_status
     FROM audit_logs WHERE entity_type = 'booking' AND entity_id = $1`,
    [bookingId],
  );
  assert.equal(audit.rows.some((row) => row.action === "booking.deleted" && row.previous_status === "approved"), true);
});

test("Booking reset rejects members and requires the exact confirmation phrase", async () => {
  const memberReset = await fetch(`${baseUrl}/api/admin/bookings/reset`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({ confirmation: "RESET BOOKINGS" }),
  });
  assert.equal(memberReset.status, 403);

  const incompleteConfirmation = await fetch(`${baseUrl}/api/admin/bookings/reset`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ confirmation: "reset" }),
  });
  assert.equal(incompleteConfirmation.status, 400);
});
