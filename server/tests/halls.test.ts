import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import { createApp } from "../src/app";
import { pool } from "../src/db/pool";

let server: Server;
let baseUrl: string;
let memberToken = "";
let memberId = 0;
const createdHallIds: number[] = [];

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
      fullName: "Discovery Tester",
      email: `discovery-${suffix}@example.com`,
      password: "Password123!",
    }),
  });
  assert.equal(regRes.status, 201);
  const regBody = (await regRes.json()) as { token: string; user: { id: number } };
  memberToken = regBody.token;
  memberId = regBody.user.id;

  const hallA = await pool.query(
    `INSERT INTO halls (name, location, capacity, hall_type, facilities, hourly_rate, is_active)
     VALUES ($1, $2, 120, 'Boutique Salon', ARRAY['Acoustic Panels', 'High-Speed Wi-Fi'], 1800, TRUE)
     RETURNING id`,
    [`Zeta Salon ${suffix}`, "North Wing"],
  );
  createdHallIds.push(Number(hallA.rows[0].id));

  const hallB = await pool.query(
    `INSERT INTO halls (name, location, capacity, hall_type, facilities, hourly_rate, is_active)
     VALUES ($1, $2, 420, 'Banquet Hall', ARRAY['Acoustic Panels', 'Chandelier Lighting'], 4800, TRUE)
     RETURNING id`,
    [`Alpha Pavilion ${suffix}`, "South Courtyard"],
  );
  createdHallIds.push(Number(hallB.rows[0].id));
});

after(async () => {
  if (memberId > 0) {
    await pool.query(`DELETE FROM member_favourites WHERE user_id = $1`, [memberId]);
    await pool.query(`DELETE FROM users WHERE id = $1`, [memberId]);
  }
  if (createdHallIds.length > 0) {
    await pool.query(`DELETE FROM halls WHERE id = ANY($1::bigint[])`, [createdHallIds]);
  }
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
  await pool.end();
});

test("GET /api/halls supports search, capacity, type, facilities, and sorting", async () => {
  const searchRes = await fetch(`${baseUrl}/api/halls?search=South%20Courtyard`);
  assert.equal(searchRes.status, 200);
  const searchBody = (await searchRes.json()) as { halls: { id: number; name: string }[] };
  assert.equal(searchBody.halls.some((h) => h.id === createdHallIds[1]), true);

  const filterRes = await fetch(
    `${baseUrl}/api/halls?minCapacity=300&hallType=Banquet%20Hall&facilities=Acoustic%20Panels,Chandelier%20Lighting`,
  );
  assert.equal(filterRes.status, 200);
  const filterBody = (await filterRes.json()) as { halls: { id: number }[] };
  assert.equal(filterBody.halls.some((h) => h.id === createdHallIds[1]), true);
  assert.equal(filterBody.halls.some((h) => h.id === createdHallIds[0]), false);

  const sortCapRes = await fetch(`${baseUrl}/api/halls?sort=capacity_desc`);
  assert.equal(sortCapRes.status, 200);
  const sortCapBody = (await sortCapRes.json()) as { halls: { capacity: number }[] };
  for (let i = 1; i < sortCapBody.halls.length; i++) {
    assert.ok(sortCapBody.halls[i - 1]!.capacity >= sortCapBody.halls[i]!.capacity);
  }

  const sortPriceRes = await fetch(`${baseUrl}/api/halls?sort=price_asc`);
  assert.equal(sortPriceRes.status, 200);
  const sortPriceBody = (await sortPriceRes.json()) as {
    halls: { hourlyRate: number | null }[];
  };
  const priced = sortPriceBody.halls.filter((h) => h.hourlyRate !== null);
  for (let i = 1; i < priced.length; i++) {
    assert.ok(priced[i - 1]!.hourlyRate! <= priced[i]!.hourlyRate!);
  }
});

test("GET /api/halls/:id returns hall details or 404", async () => {
  const detailRes = await fetch(`${baseUrl}/api/halls/${createdHallIds[0]}`);
  assert.equal(detailRes.status, 200);
  const detailBody = (await detailRes.json()) as { hall: { id: number; hallType: string } };
  assert.equal(detailBody.hall.id, createdHallIds[0]);
  assert.equal(detailBody.hall.hallType, "Boutique Salon");

  const missingRes = await fetch(`${baseUrl}/api/halls/99999999`);
  assert.equal(missingRes.status, 404);
});

test("Member favourites endpoints require auth and persist in PostgreSQL", async () => {
  const unauthRes = await fetch(`${baseUrl}/api/halls/favourites`);
  assert.equal(unauthRes.status, 401);

  const addRes = await fetch(`${baseUrl}/api/halls/${createdHallIds[0]}/favourite`, {
    method: "POST",
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  assert.equal(addRes.status, 201);

  const listRes = await fetch(`${baseUrl}/api/halls/favourites`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  assert.equal(listRes.status, 200);
  const listBody = (await listRes.json()) as { hallIds: number[]; halls: { id: number }[] };
  assert.equal(listBody.hallIds.includes(createdHallIds[0]!), true);

  const delRes = await fetch(`${baseUrl}/api/halls/${createdHallIds[0]}/favourite`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  assert.equal(delRes.status, 200);

  const afterDelRes = await fetch(`${baseUrl}/api/halls/favourites`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  assert.equal(afterDelRes.status, 200);
  const afterDelBody = (await afterDelRes.json()) as { hallIds: number[] };
  assert.equal(afterDelBody.hallIds.includes(createdHallIds[0]!), false);
});
