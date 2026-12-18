import type { Pool, PoolClient, QueryResult } from "pg";

export type DbClient = Pick<Pool, "query"> | Pick<PoolClient, "query">;

export type DayAvailabilityStatus =
  | "available"
  | "partially_occupied"
  | "fully_booked"
  | "maintenance";

export interface MonthlyDayAvailability {
  date: string;
  status: DayAvailabilityStatus;
  bookingCount: number;
  maintenanceCount: number;
  availableSlotCount: number;
}

const OPERATING_START_HOUR = 8;
const OPERATING_END_HOUR = 22;

function toMinutes(timeStr: string): number {
  const [hoursStr = "0", minutesStr = "0"] = timeStr.split(":");
  return Number(hoursStr) * 60 + Number(minutesStr);
}

export function buildMonthlyAvailabilityDays(params: {
  month: string;
  bookings: { date: string; startTime: string; endTime: string }[];
  blocks: { date: string; startTime: string; endTime: string }[];
}): MonthlyDayAvailability[] {
  const [yearStr = "2026", monthStr = "01"] = params.month.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const bookingsByDate = new Map<string, { start: number; end: number }[]>();
  for (const b of params.bookings) {
    const list = bookingsByDate.get(b.date) ?? [];
    list.push({ start: toMinutes(b.startTime), end: toMinutes(b.endTime) });
    bookingsByDate.set(b.date, list);
  }

  const blocksByDate = new Map<string, { start: number; end: number }[]>();
  for (const blk of params.blocks) {
    const list = blocksByDate.get(blk.date) ?? [];
    list.push({ start: toMinutes(blk.startTime), end: toMinutes(blk.endTime) });
    blocksByDate.set(blk.date, list);
  }

  const days: MonthlyDayAvailability[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${yearStr}-${monthStr}-${String(day).padStart(2, "0")}`;
    const dayBookings = bookingsByDate.get(date) ?? [];
    const dayBlocks = blocksByDate.get(date) ?? [];
    const occupied = [...dayBookings, ...dayBlocks];

    let availableSlotCount = 0;
    for (let hour = OPERATING_START_HOUR; hour < OPERATING_END_HOUR; hour++) {
      const slotStart = hour * 60;
      const slotEnd = (hour + 1) * 60;
      const overlaps = occupied.some(
        (interval) => interval.start < slotEnd && interval.end > slotStart,
      );
      if (!overlaps) {
        availableSlotCount++;
      }
    }

    let status: DayAvailabilityStatus = "available";
    if (dayBlocks.length > 0) {
      status = "maintenance";
    } else if (dayBookings.length > 0 && availableSlotCount === 0) {
      status = "fully_booked";
    } else if (dayBookings.length > 0) {
      status = "partially_occupied";
    }

    days.push({
      date,
      status,
      bookingCount: dayBookings.length,
      maintenanceCount: dayBlocks.length,
      availableSlotCount,
    });
  }

  return days;
}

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
