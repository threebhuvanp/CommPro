import { ChevronLeft, ChevronRight, Clock, Wrench } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { bookingsApi, getApiErrorMessage } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type {
  AvailabilityResponse,
  DayAvailabilityStatus,
  MonthlyDayAvailability,
} from "../types/api";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const OPERATING_HOURS = Array.from({ length: 14 }, (_, idx) => {
  const startHour = 8 + idx;
  const endHour = startHour + 1;
  return {
    startTime: `${String(startHour).padStart(2, "0")}:00`,
    endTime: `${String(endHour).padStart(2, "0")}:00`,
  };
});

function toMinutes(timeStr: string): number {
  const [h = "0", m = "0"] = timeStr.split(":");
  return Number(h) * 60 + Number(m);
}

function addMonths(yearMonth: string, delta: number): string {
  const [y = "2026", m = "01"] = yearMonth.split("-");
  const date = new Date(Date.UTC(Number(y), Number(m) - 1 + delta, 1));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatMonthTitle(yearMonth: string): string {
  const [y = "2026", m = "01"] = yearMonth.split("-");
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function getStatusClasses(status: DayAvailabilityStatus, isSelected: boolean): string {
  if (isSelected) {
    return "border-[#242522] bg-[#242522] text-[#F3F0E9] dark:border-[#C5B08B] dark:bg-[#C5B08B] dark:text-[#151613]";
  }
  switch (status) {
    case "partially_occupied":
      return "border-[#A18B68]/45 bg-[#A18B68]/10 text-[#242522] hover:border-[#A18B68] dark:border-[#C5B08B]/40 dark:bg-[#C5B08B]/10 dark:text-[#F3F0E9]";
    case "fully_booked":
      return "border-[#8C3B3B]/35 bg-[#8C3B3B]/10 text-[#6E2626] hover:border-[#8C3B3B]/60 dark:border-[#D98282]/35 dark:bg-[#D98282]/10 dark:text-[#F2C6C6]";
    case "maintenance":
      return "border-[#9A6B2F]/40 bg-[#9A6B2F]/12 text-[#6B481B] hover:border-[#9A6B2F] dark:border-[#D4A663]/40 dark:bg-[#D4A663]/12 dark:text-[#E8C78E]";
    default:
      return "border-[#D9D2C5]/80 bg-[#F3F0E9]/60 text-[#242522] hover:border-[#A18B68] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#F3F0E9] dark:hover:border-[#C5B08B]";
  }
}

export function MonthlyAvailabilityCalendar({
  hallId,
  selectedDate,
  onSelectDate,
  dayAvailability,
  selectedStartTime,
  selectedEndTime,
  onSelectTimeSlot,
}: {
  hallId: number;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  dayAvailability?: AvailabilityResponse | null;
  selectedStartTime?: string;
  selectedEndTime?: string;
  onSelectTimeSlot?: (startTime: string, endTime: string) => void;
}) {
  const reducedMotion = useReducedMotion();
  const today = getTodayInputDate();
  const currentMonth = today.slice(0, 7);

  const [displayMonth, setDisplayMonth] = useState<string>(() =>
    selectedDate ? selectedDate.slice(0, 7) : currentMonth,
  );
  const [days, setDays] = useState<MonthlyDayAvailability[]>([]);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [monthError, setMonthError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedDate && selectedDate.slice(0, 7) !== displayMonth) {
      setDisplayMonth(selectedDate.slice(0, 7));
    }
  }, [selectedDate]);

  useEffect(() => {
    if (!hallId || !displayMonth) return;
    let cancelled = false;
    setLoadingMonth(true);
    setMonthError(null);

    bookingsApi
      .monthAvailability(hallId, displayMonth)
      .then((res) => {
        if (!cancelled) {
          setDays(res.days);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMonthError(getApiErrorMessage(err, "Failed to load monthly availability"));
          setDays([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingMonth(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hallId, displayMonth]);

  const leadingEmptyDays = useMemo(() => {
    const [y = "2026", m = "01"] = displayMonth.split("-");
    return new Date(Date.UTC(Number(y), Number(m) - 1, 1)).getUTCDay();
  }, [displayMonth]);

  const canGoPrev = displayMonth > currentMonth;

  const slotStatuses = useMemo(() => {
    if (!dayAvailability) return [];
    const unavailable = dayAvailability.unavailableSlots.map((slot) => ({
      type: slot.type,
      start: toMinutes(slot.startTime),
      end: toMinutes(slot.endTime),
      reason: slot.type === "maintenance" ? slot.reason : undefined,
    }));

    return OPERATING_HOURS.map((slot) => {
      const s = toMinutes(slot.startTime);
      const e = toMinutes(slot.endTime);
      const conflict = unavailable.find((u) => u.start < e && u.end > s);
      return {
        ...slot,
        conflictType: conflict?.type ?? null,
        conflictReason: conflict?.reason,
      };
    });
  }, [dayAvailability]);

  return (
    <div className="space-y-5 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-5 sm:p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
      {/* Month Header */}
      <div className="flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#A18B68] dark:text-[#C5B08B]">
            Availability Calendar
          </p>
          <motion.h2
            key={displayMonth}
            initial={reducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.16 }}
            className="mt-0.5 font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]"
          >
            {formatMonthTitle(displayMonth)}
          </motion.h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => setDisplayMonth((m) => addMonths(m, -1))}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D9D2C5] text-[#242522] transition-colors hover:border-[#A18B68] disabled:cursor-not-allowed disabled:opacity-35 dark:border-[#383932] dark:text-[#F3F0E9]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDisplayMonth((m) => addMonths(m, 1))}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D9D2C5] text-[#242522] transition-colors hover:border-[#A18B68] dark:border-[#383932] dark:text-[#F3F0E9]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {monthError ? (
        <p className="text-xs text-[#8C3B3B] dark:text-[#E59898]">{monthError}</p>
      ) : null}

      {/* Calendar Grid */}
      <div>
        <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((day) => (
            <span
              key={day}
              className="py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]"
            >
              {day}
            </span>
          ))}
        </div>

        {loadingMonth ? (
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 35 }).map((_, i) => (
              <div
                key={i}
                className="h-10 animate-pulse rounded-lg bg-[#EAE4D8]/60 dark:bg-[#262722]"
              />
            ))}
          </div>
        ) : (
          <motion.div
            key={displayMonth}
            initial={reducedMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: "easeOut" }}
            className="grid grid-cols-7 gap-1.5"
          >
            {Array.from({ length: leadingEmptyDays }).map((_, i) => (
              <div key={`empty-${i}`} aria-hidden="true" />
            ))}

            {days.map((day) => {
              const isPast = day.date < today;
              const isSelected = day.date === selectedDate;
              const dayNumber = Number(day.date.slice(8, 10));

              return (
                <motion.button
                  key={day.date}
                  type="button"
                  disabled={isPast}
                  onClick={() => onSelectDate(day.date)}
                  title={`${formatDate(day.date)} — ${day.status.replace("_", " ")} (${day.availableSlotCount} open 1h slots)`}
                  aria-label={`${formatDate(day.date)}, ${day.status.replace("_", " ")}`}
                  aria-pressed={isSelected}
                  whileTap={reducedMotion || isPast ? undefined : { scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  className={`relative flex h-10 flex-col items-center justify-center rounded-lg border text-xs font-medium transition-colors ${
                    isPast
                      ? "cursor-not-allowed border-transparent bg-transparent text-[#9E998E]/45 dark:text-[#6E6A61]/45"
                      : getStatusClasses(day.status, isSelected)
                  }`}
                >
                  <span>{dayNumber}</span>
                  {!isPast && day.status !== "available" ? (
                    <span
                      className={`mt-0.5 h-1 w-1 rounded-full ${
                        isSelected
                          ? "bg-current"
                          : day.status === "maintenance"
                            ? "bg-[#9A6B2F] dark:bg-[#D4A663]"
                            : day.status === "fully_booked"
                              ? "bg-[#8C3B3B] dark:bg-[#E59898]"
                              : "bg-[#A18B68] dark:bg-[#C5B08B]"
                      }`}
                    />
                  ) : null}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#D9D2C5]/70 pt-3.5 text-[11px] text-[#5C5850] dark:border-[#2E2F29] dark:text-[#B8B2A6]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-[#D9D2C5] bg-[#F3F0E9] dark:border-[#383932] dark:bg-[#151613]" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#A18B68] dark:bg-[#C5B08B]" />
          Partially Occupied
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#8C3B3B] dark:bg-[#E59898]" />
          Fully Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#9A6B2F] dark:bg-[#D4A663]" />
          Maintenance
        </span>
      </div>

      {/* Valid Time Slot Picker */}
      {onSelectTimeSlot && dayAvailability ? (
        <div className="space-y-2.5 border-t border-[#D9D2C5]/70 pt-4 dark:border-[#2E2F29]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]">
              Select a 1-Hour Slot · {formatDate(selectedDate)}
            </p>
            <Clock className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {slotStatuses.map((slot) => {
              const disabled = slot.conflictType !== null;
              const isSelectedSlot =
                selectedStartTime === slot.startTime && selectedEndTime === slot.endTime;

              return (
                <motion.button
                  key={slot.startTime}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectTimeSlot(slot.startTime, slot.endTime)}
                  whileTap={reducedMotion || disabled ? undefined : { scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  title={
                    slot.conflictType === "maintenance"
                      ? `Maintenance: ${slot.conflictReason ?? "Scheduled"}`
                      : slot.conflictType === "booking"
                        ? "Reserved"
                        : `Select ${formatTime(slot.startTime)} – ${formatTime(slot.endTime)}`
                  }
                  className={`flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    disabled
                      ? "cursor-not-allowed border-[#D9D2C5]/50 bg-[#EAE4D8]/40 text-[#9E998E] line-through dark:border-[#2E2F29] dark:bg-[#151613]/60 dark:text-[#6E6A61]"
                      : isSelectedSlot
                        ? "border-[#242522] bg-[#242522] text-[#F3F0E9] dark:border-[#C5B08B] dark:bg-[#C5B08B] dark:text-[#151613]"
                        : "border-[#D9D2C5] bg-[#F3F0E9]/60 text-[#242522] hover:border-[#A18B68] dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:hover:border-[#C5B08B]"
                  }`}
                >
                  {slot.conflictType === "maintenance" ? (
                    <Wrench className="h-3 w-3 shrink-0" />
                  ) : null}
                  <span>{formatTime(slot.startTime)}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
