import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app";
import { pool } from "../src/db/pool";

let server: Server;
let baseUrl: string;
let memberToken = "";
let memberId = 0;
let adminToken = "";
let adminId = 0;
let testHallId = 0;
const createdBookingIds: number[] = [];
const createdBlockIds: number[] = [];

function getTargetMonthAndDates(): {
  month: string;
  partialDate: string;
  fullDate: string;
  maintDate: string;
  openDate: string;
} {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const year = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, "0");
  const month = `${year}-${m}`;
  return {
    month,
    partialDate: `${month}-10`,
    fullDate: `${month}-11`,
    maintDate: `${month}-12`,
    openDate: `${month}-15`,
  };
}

const dates = getTargetMonthAndDates();

before(async () => {
  const app = createApp();
  server = app.listen(0);
  const address = server.address();
  assert.ok(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;

  const suffix = Date.now();
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "Calendar Tester",
      email: `calendar-${suffix}@example.com`,
      password: "Password123!",
    }),
  });
  assert.equal(regRes.status, 201);
  const regBody = (await regRes.json()) as { token: string; user: { id: number } };
  memberToken = regBody.token;
  memberId = regBody.user.id;

  const adminEmail = `calendar-admin-${suffix}@example.com`;
  const adminHash = await bcrypt.hash("AdminPass123!", 10);
  const adminInsert = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     RETURNING id`,
    ["Calendar Admin", adminEmail, adminHash],
  );
  adminId = Number(adminInsert.rows[0].id);

  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail, password: "AdminPass123!" }),
  });
  assert.equal(adminLogin.status, 200);
  adminToken = ((await adminLogin.json()) as { token: string }).token;

  const hallInsert = await pool.query(
    `INSERT INTO halls (name, location, capacity, hall_type, is_active)
     VALUES ($1, 'Garden Wing', 150, 'Salon', TRUE)
     RETURNING id`,
    [`Calendar Hall ${suffix}`],
  );
  testHallId = Number(hallInsert.rows[0].id);
});

after(async () => {
  if (createdBookingIds.length > 0) {
    await pool.query(`DELETE FROM audit_logs WHERE entity_type = 'booking' AND entity_id = ANY($1::bigint[])`, [createdBookingIds]);
    await pool.query(`DELETE FROM bookings WHERE id = ANY($1::bigint[])`, [createdBookingIds]);
  }
  if (createdBlockIds.length > 0) {
    await pool.query(`DELETE FROM audit_logs WHERE entity_type = 'hall_block' AND entity_id = ANY($1::bigint[])`, [createdBlockIds]);
    await pool.query(`DELETE FROM hall_blocks WHERE id = ANY($1::bigint[])`, [createdBlockIds]);
  }
  if (testHallId > 0) {
    await pool.query(`DELETE FROM halls WHERE id = $1`, [testHallId]);
  }
  if (memberId > 0) {
    await pool.query(`DELETE FROM users WHERE id = $1`, [memberId]);
  }
  if (adminId > 0) {
    await pool.query(`DELETE FROM users WHERE id = $1`, [adminId]);
  }
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
  await pool.end();
});

test("Monthly availability reflects available, partially_occupied, fully_booked, and maintenance dates", async () => {
  // 1. Create and approve a partial booking (10:00 - 12:00)
  const partialRes = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
    },
    body: JSON.stringify({
      hallId: testHallId,
      eventName: "Morning Seminar",
      bookingDate: dates.partialDate,
      startTime: "10:00",
      endTime: "12:00",
      attendees: 40,
    }),
  });
  assert.equal(partialRes.status, 201);
  const partialId = ((await partialRes.json()) as { booking: { id: number } }).booking.id;
  createdBookingIds.push(partialId);

  const approvePartial = await fetch(`${baseUrl}/api/admin/bookings/${partialId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved" }),
  });
  assert.equal(approvePartial.status, 200);

  // 2. Create and approve a full-day booking (08:00 - 22:00)
  const fullRes = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
    },
    body: JSON.stringify({
      hallId: testHallId,
      eventName: "Full Day Gala",
      bookingDate: dates.fullDate,
      startTime: "08:00",
      endTime: "22:00",
      attendees: 100,
    }),
  });
  assert.equal(fullRes.status, 201);
  const fullId = ((await fullRes.json()) as { booking: { id: number } }).booking.id;
  createdBookingIds.push(fullId);

  const approveFull = await fetch(`${baseUrl}/api/admin/bookings/${fullId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved" }),
  });
  assert.equal(approveFull.status, 200);

  // 3. Create a maintenance block on maintDate
  const blockRes = await fetch(`${baseUrl}/api/admin/blocks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      hallId: testHallId,
      blockDate: dates.maintDate,
      startTime: "09:00",
      endTime: "13:00",
      reason: "Acoustic calibration",
    }),
  });
  assert.equal(blockRes.status, 201);
  createdBlockIds.push(((await blockRes.json()) as { block: { id: number } }).block.id);

  // 4. Query monthly availability
  const monthRes = await fetch(
    `${baseUrl}/api/bookings/availability/month?hall_id=${testHallId}&month=${dates.month}`,
    {
      headers: { Authorization: `Bearer ${memberToken}` },
    },
  );
  assert.equal(monthRes.status, 200);
  const monthBody = (await monthRes.json()) as {
    days: { date: string; status: string; availableSlotCount: number }[];
  };

  const byDate = new Map(monthBody.days.map((d) => [d.date, d]));
  assert.equal(byDate.get(dates.partialDate)?.status, "partially_occupied");
  assert.equal(byDate.get(dates.partialDate)?.availableSlotCount, 12);
  assert.equal(byDate.get(dates.fullDate)?.status, "fully_booked");
  assert.equal(byDate.get(dates.fullDate)?.availableSlotCount, 0);
  assert.equal(byDate.get(dates.maintDate)?.status, "maintenance");
  assert.equal(byDate.get(dates.openDate)?.status, "available");
  assert.equal(byDate.get(dates.openDate)?.availableSlotCount, 14);
});

test("Month and date validation rejects malformed dates and overlapping bookings/maintenance", async () => {
  const invalidMonth = await fetch(
    `${baseUrl}/api/bookings/availability/month?hall_id=${testHallId}&month=2026-13`,
    { headers: { Authorization: `Bearer ${memberToken}` } },
  );
  assert.equal(invalidMonth.status, 400);

  const overlapBooking = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
    },
    body: JSON.stringify({
      hallId: testHallId,
      eventName: "Overlapping Event",
      bookingDate: dates.partialDate,
      startTime: "11:00",
      endTime: "13:00",
      attendees: 20,
    }),
  });
  assert.equal(overlapBooking.status, 409);

  const overlapMaint = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
    },
    body: JSON.stringify({
      hallId: testHallId,
      eventName: "Maintenance Conflict Event",
      bookingDate: dates.maintDate,
      startTime: "10:00",
      endTime: "11:00",
      attendees: 20,
    }),
  });
  assert.equal(overlapMaint.status, 409);
});
