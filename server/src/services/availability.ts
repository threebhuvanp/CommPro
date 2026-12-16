import type { Pool, PoolClient, QueryResult } from "pg";

export type DbClient = Pick<Pool, "query"> | Pick<PoolClient, "query">;

export async function hasOverlappingApprovedBooking(
  db: DbClient,
  params: {
    hallId: number;
    date: string;
    startTime: string;
    endTime: string;
    excludeBookingId?: number;
  },
): Promise<boolean> {
  const result: QueryResult<{ id: unknown }> = await db.query(
    `SELECT id
     FROM bookings
     WHERE hall_id = $1
       AND status = 'approved'
       AND booking_date = $2::date
       AND start_time < $4::time
       AND end_time > $3::time
       AND ($5::bigint IS NULL OR id <> $5)
     LIMIT 1`,
    [
      params.hallId,
      params.date,
      params.startTime,
      params.endTime,
      params.excludeBookingId ?? null,
    ],
  );
  return result.rows.length > 0;
}

export async function hasOverlappingMaintenanceBlock(
  db: DbClient,
  params: {
    hallId: number;
    date: string;
    startTime: string;
    endTime: string;
  },
): Promise<boolean> {
  const result: QueryResult<{ id: unknown }> = await db.query(
    `SELECT id
     FROM hall_blocks
     WHERE hall_id = $1
       AND block_date = $2::date
       AND start_time < $4::time
       AND end_time > $3::time
     LIMIT 1`,
    [params.hallId, params.date, params.startTime, params.endTime],
  );
  return result.rows.length > 0;
}
