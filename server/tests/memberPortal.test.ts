import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app";
import { pool } from "../src/db/pool";

let server: Server;
let baseUrl: string;
let memberAToken = "";
let memberAId = 0;
let memberBToken = "";
let memberBId = 0;
let adminToken = "";
let adminId = 0;
let testHallId = 0;
const createdBookingIds: number[] = [];

function getFutureDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

before(async () => {
  const app = createApp();
  server = app.listen(0);
  const address = server.address();
  assert.ok(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;

  const suffix = Date.now();
  const regA = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "Portal Member A",
      email: `portal-a-${suffix}@example.com`,
      password: "Password123!",
    }),
  });
  assert.equal(regA.status, 201);
  const bodyA = (await regA.json()) as { token: string; user: { id: number } };
  memberAToken = bodyA.token;
  memberAId = bodyA.user.id;

  const regB = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "Portal Member B",
      email: `portal-b-${suffix}@example.com`,
      password: "Password123!",
    }),
  });
  assert.equal(regB.status, 201);
  const bodyB = (await regB.json()) as { token: string; user: { id: number } };
  memberBToken = bodyB.token;
  memberBId = bodyB.user.id;

  const adminEmail = `portal-admin-${suffix}@example.com`;
  const adminHash = await bcrypt.hash("AdminPass123!", 10);
  const adminInsert = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     RETURNING id`,
    ["Portal Admin", adminEmail, adminHash],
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
     VALUES ($1, 'East Wing', 200, 'Salon', TRUE)
     RETURNING id`,
    [`Portal Hall ${suffix}`],
  );
  testHallId = Number(hallInsert.rows[0].id);
});

after(async () => {
  if (createdBookingIds.length > 0) {
    await pool.query(
      `DELETE FROM audit_logs WHERE entity_type = 'booking' AND entity_id = ANY($1::bigint[])`,
      [createdBookingIds],
    );
    await pool.query(`DELETE FROM notifications WHERE booking_id = ANY($1::bigint[])`, [
      createdBookingIds,
    ]);
    await pool.query(`DELETE FROM bookings WHERE id = ANY($1::bigint[])`, [createdBookingIds]);
  }
  if (testHallId > 0) {
    await pool.query(`DELETE FROM halls WHERE id = $1`, [testHallId]);
  }
  for (const uid of [memberAId, memberBId, adminId]) {
    if (uid > 0) {
      await pool.query(`DELETE FROM notifications WHERE user_id = $1`, [uid]);
      await pool.query(`DELETE FROM users WHERE id = $1`, [uid]);
    }
  }
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
  await pool.end();
});

test("PATCH /api/auth/me updates member profile without allowing role escalation", async () => {
  const updateRes = await fetch(`${baseUrl}/api/auth/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({ fullName: "Portal Member Updated", phone: "9988776655" }),
  });
  assert.equal(updateRes.status, 200);
  const updateBody = (await updateRes.json()) as {
    user: { fullName: string; phone: string | null; role: string };
  };
  assert.equal(updateBody.user.fullName, "Portal Member Updated");
  assert.equal(updateBody.user.phone, "9988776655");
  assert.equal(updateBody.user.role, "member");

  const escalationRes = await fetch(`${baseUrl}/api/auth/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({ fullName: "Hacker", role: "admin" }),
  });
  assert.equal(escalationRes.status, 400);
});

test("Member cancellation request, admin review, timeline, and persistent notifications are isolated per user", async () => {
  const createRes = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({
      hallId: testHallId,
      eventName: "Member Symposium",
      bookingDate: getFutureDate(20),
      startTime: "10:00",
      endTime: "12:00",
      attendees: 50,
    }),
  });
  assert.equal(createRes.status, 201);
  const bookingId = ((await createRes.json()) as { booking: { id: number } }).booking.id;
  createdBookingIds.push(bookingId);

  // Admin approves -> creates persistent notification for Member A
  const approveRes = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved", adminNotes: "Confirmed." }),
  });
  assert.equal(approveRes.status, 200);

  // Member B cannot request cancellation or read Member A's timeline
  const forbiddenCancel = await fetch(`${baseUrl}/api/bookings/${bookingId}/cancel-request`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberBToken}`,
    },
    body: JSON.stringify({ reason: "Not my booking" }),
  });
  assert.equal(forbiddenCancel.status, 403);

  const forbiddenTimeline = await fetch(`${baseUrl}/api/bookings/${bookingId}/timeline`, {
    headers: { Authorization: `Bearer ${memberBToken}` },
  });
  assert.equal(forbiddenTimeline.status, 403);

  // Member A requests cancellation (booking is NOT deleted)
  const cancelReqRes = await fetch(`${baseUrl}/api/bookings/${bookingId}/cancel-request`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberAToken}`,
    },
    body: JSON.stringify({ reason: "Rescheduling event date" }),
  });
  assert.equal(cancelReqRes.status, 200);
  const cancelReqBody = (await cancelReqRes.json()) as {
    booking: { status: string; cancellationStatus: string };
  };
  assert.equal(cancelReqBody.booking.status, "approved");
  assert.equal(cancelReqBody.booking.cancellationStatus, "pending");

  // Admin approves cancellation -> status becomes 'cancelled', notification created
  const reviewCancelRes = await fetch(
    `${baseUrl}/api/admin/bookings/${bookingId}/cancellation`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ decision: "approved", adminNotes: "Refund processed" }),
    },
  );
  assert.equal(reviewCancelRes.status, 200);
  const reviewCancelBody = (await reviewCancelRes.json()) as {
    booking: { status: string; cancellationStatus: string };
  };
  assert.equal(reviewCancelBody.booking.status, "cancelled");
  assert.equal(reviewCancelBody.booking.cancellationStatus, "approved");

  // Timeline contains submitted, approved, cancellation_requested, cancellation_approved
  const timelineRes = await fetch(`${baseUrl}/api/bookings/${bookingId}/timeline`, {
    headers: { Authorization: `Bearer ${memberAToken}` },
  });
  assert.equal(timelineRes.status, 200);
  const timelineBody = (await timelineRes.json()) as {
    events: { event: string }[];
  };
  assert.deepEqual(
    timelineBody.events.map((e) => e.event),
    [
      "booking.submitted",
      "booking.approved",
      "booking.cancellation_requested",
      "booking.cancellation_approved",
    ],
  );

  // Notifications belong strictly to Member A
  const notifARes = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${memberAToken}` },
  });
  assert.equal(notifARes.status, 200);
  const notifABody = (await notifARes.json()) as {
    notifications: { id: number; isRead: boolean }[];
    unreadCount: number;
  };
  assert.equal(notifABody.unreadCount, 2);

  const notifBRes = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${memberBToken}` },
  });
  assert.equal(notifBRes.status, 200);
  const notifBBody = (await notifBRes.json()) as {
    notifications: { id: number }[];
    unreadCount: number;
  };
  assert.equal(notifBBody.unreadCount, 0);

  // Member B cannot mark Member A's notification read
  const firstNotifId = notifABody.notifications[0]!.id;
  const crossMarkRes = await fetch(`${baseUrl}/api/notifications/${firstNotifId}/read`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${memberBToken}` },
  });
  assert.equal(crossMarkRes.status, 404);

  // Member A marks all read
  const readAllRes = await fetch(`${baseUrl}/api/notifications/read-all`, {
    method: "POST",
    headers: { Authorization: `Bearer ${memberAToken}` },
  });
  assert.equal(readAllRes.status, 200);

  const afterReadRes = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${memberAToken}` },
  });
  const afterReadBody = (await afterReadRes.json()) as { unreadCount: number };
  assert.equal(afterReadBody.unreadCount, 0);
});

test("Member notification preferences persist and control alert creation", async () => {
  const prefRes = await fetch(`${baseUrl}/api/auth/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberBToken}`,
    },
    body: JSON.stringify({
      notifyBookingUpdates: false,
      notifyCancellationUpdates: true,
    }),
  });
  assert.equal(prefRes.status, 200);
  const prefBody = (await prefRes.json()) as {
    user: { notifyBookingUpdates: boolean; notifyCancellationUpdates: boolean };
  };
  assert.equal(prefBody.user.notifyBookingUpdates, false);
  assert.equal(prefBody.user.notifyCancellationUpdates, true);

  const createRes = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberBToken}`,
    },
    body: JSON.stringify({
      hallId: testHallId,
      eventName: "Muted Alert Event",
      bookingDate: getFutureDate(22),
      startTime: "14:00",
      endTime: "16:00",
      attendees: 30,
    }),
  });
  assert.equal(createRes.status, 201);
  const bookingId = ((await createRes.json()) as { booking: { id: number } }).booking.id;
  createdBookingIds.push(bookingId);

  const approveRes = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "approved" }),
  });
  assert.equal(approveRes.status, 200);

  const notifBRes = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${memberBToken}` },
  });
  assert.equal(notifBRes.status, 200);
  const notifBBody = (await notifBRes.json()) as { notifications: unknown[] };
  assert.equal(notifBBody.notifications.length, 0);
});
