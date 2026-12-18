import { CalendarPlus, CheckCircle2, Clock, Info, Loader2, Users, Wrench } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { HallImage } from "../components/HallImage";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { MonthlyAvailabilityCalendar } from "../components/MonthlyAvailabilityCalendar";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import { bookingsApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { AvailabilityResponse, Booking, Hall } from "../types/api";

export function BookHallPage() {
  const reducedMotion = useReducedMotion();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialHallId = Number(searchParams.get("hallId") || 0);
  const initialDate = searchParams.get("date") || getTodayInputDate();
  const initialStartTime = searchParams.get("startTime") || "10:00";
  const initialEndTime = searchParams.get("endTime") || "12:00";

  const [halls, setHalls] = useState<Hall[]>([]);
  const [loadingHalls, setLoadingHalls] = useState(true);
  const [hallsError, setHallsError] = useState<string | null>(null);

  const [hallId, setHallId] = useState<number>(initialHallId);
  const [bookingDate, setBookingDate] = useState<string>(initialDate);
  const [startTime, setStartTime] = useState<string>(initialStartTime);
  const [endTime, setEndTime] = useState<string>(initialEndTime);
  const [eventName, setEventName] = useState<string>("");
  const [eventDescription, setEventDescription] = useState<string>("");
  const [attendees, setAttendees] = useState<string>("50");

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const loadHalls = useCallback(async () => {
    setLoadingHalls(true);
    setHallsError(null);
    try {
      const data = await hallsApi.list(true);
      setHalls(data);
      if (data.length > 0 && !data.some((h) => h.id === initialHallId)) {
        setHallId(data[0]!.id);
      } else if (initialHallId > 0) {
        setHallId(initialHallId);
      }
    } catch (err) {
      setHallsError(getApiErrorMessage(err, "Failed to load halls"));
    } finally {
      setLoadingHalls(false);
    }
  }, [initialHallId]);

  useEffect(() => {
    void loadHalls();
  }, [loadHalls]);

  useEffect(() => {
    if (!hallId || !bookingDate) return;
    let cancelled = false;
    setLoadingAvail(true);
    bookingsApi
      .availability(hallId, bookingDate)
      .then((res) => {
        if (!cancelled) setAvailability(res);
      })
      .catch(() => {
        if (!cancelled) setAvailability(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingAvail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hallId, bookingDate]);

  const selectedHall = halls.find((h) => h.id === hallId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsedAttendees = Number(attendees);
    if (!Number.isInteger(parsedAttendees) || parsedAttendees <= 0) {
      setSubmitError("Attendees must be a positive whole number.");
      return;
    }
    if (selectedHall && parsedAttendees > selectedHall.capacity) {
      setSubmitError(
        `Attendee count cannot exceed ${selectedHall.name} capacity (${selectedHall.capacity}).`,
      );
      return;
    }
    if (startTime >= endTime) {
      setSubmitError("End time must be after start time.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await bookingsApi.create({
        hallId,
        eventName: eventName.trim(),
        eventDescription: eventDescription.trim() ? eventDescription.trim() : null,
        bookingDate,
        startTime,
        endTime,
        attendees: parsedAttendees,
      });
      showToast("Booking request submitted for admin review!", "success");
      setConfirmedBooking(created);
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to submit booking request");
      setSubmitError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClassName =
    "w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3.5 py-2.5 text-sm text-[#242522] placeholder:text-[#9E998E] transition-[border-color,box-shadow] duration-200 focus:border-[#A18B68] focus:outline-none focus:ring-2 focus:ring-[#A18B68]/15 dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]";

  const labelClassName =
    "mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]";

  return (
    <div className="space-y-8">
      <div className="border-b border-[#D9D2C5] pb-6 dark:border-[#2E2F29]">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
          Reservations
        </p>
        <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
          Request a Hall Booking
        </h1>
        <p className="mt-1.5 text-sm text-[#6E6A61] dark:text-[#9E998E]">
          Submit a reservation request. Bookings are confirmed upon administrator review.
        </p>
      </div>

      {loadingHalls ? <LoadingSpinner label="Loading available halls..." /> : null}
      {hallsError ? <ErrorBanner message={hallsError} onRetry={loadHalls} /> : null}

      {!loadingHalls && !hallsError ? (
        confirmedBooking ? (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-2xl rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-8 text-center sm:p-10 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
          >
            <motion.div
              initial={reducedMotion ? false : { scale: 0.75, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: reducedMotion ? 0 : 0.06, type: "spring", stiffness: 260, damping: 18 }}
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#3E6B52]/30 bg-[#3E6B52]/10 text-[#2D523D] dark:border-[#7BB694]/30 dark:text-[#A8D5BA]"
            >
              <CheckCircle2 className="h-6 w-6" />
            </motion.div>
            <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
              Reservation Request Received
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal text-[#242522] dark:text-[#F3F0E9]">
              {confirmedBooking.eventName}
            </h2>
            <div className="mt-3 flex justify-center">
              <StatusBadge status={confirmedBooking.status} />
            </div>

            <div className="mt-6 grid gap-3 rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/60 p-5 text-left text-xs text-[#5C5850] sm:grid-cols-2 dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#B8B2A6]">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]">
                  Venue
                </span>
                <span className="mt-0.5 block font-medium text-[#242522] dark:text-[#F3F0E9]">
                  {selectedHall?.name ?? `Hall #${confirmedBooking.hallId}`}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]">
                  Date &amp; Time
                </span>
                <span className="mt-0.5 block font-medium text-[#242522] dark:text-[#F3F0E9]">
                  {formatDate(confirmedBooking.bookingDate)} ·{" "}
                  {formatTime(confirmedBooking.startTime)} –{" "}
                  {formatTime(confirmedBooking.endTime)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]">
                  Attendees
                </span>
                <span className="mt-0.5 block font-medium text-[#242522] dark:text-[#F3F0E9]">
                  {confirmedBooking.attendees} guests
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]">
                  Reference
                </span>
                <span className="mt-0.5 block font-medium text-[#242522] dark:text-[#F3F0E9]">
                  Request #{confirmedBooking.id}
                </span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/bookings"
                className="rounded-full bg-[#242522] px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
              >
                View My Reservations
              </Link>
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setEventName("");
                  setEventDescription("");
                }}
                className="rounded-full border border-[#D9D2C5] px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#242522] transition-colors hover:border-[#242522] dark:border-[#383932] dark:text-[#F3F0E9]"
              >
                Submit Another Request
              </button>
            </div>
          </motion.div>
        ) : halls.length === 0 ? (
          <div className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-10 text-center text-sm text-[#6E6A61] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#9E998E]">
            No active community halls are currently available for booking.
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Booking Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-8 lg:col-span-2 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
            >
              {submitError ? <ErrorBanner message={submitError} /> : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="hallId" className={labelClassName}>
                    Community Hall
                  </label>
                  <select
                    id="hallId"
                    value={hallId}
                    onChange={(e) => setHallId(Number(e.target.value))}
                    className={inputClassName}
                  >
                    {halls.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} — {h.location} (Max {h.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bookingDate" className={labelClassName}>
                    Booking Date
                  </label>
                  <input
                    id="bookingDate"
                    type="date"
                    required
                    min={getTodayInputDate()}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label htmlFor="attendees" className={labelClassName}>
                    Expected Attendees{" "}
                    {selectedHall ? (
                      <span className="normal-case tracking-normal text-[#9E998E]">
                        (max {selectedHall.capacity})
                      </span>
                    ) : null}
                  </label>
                  <div className="relative">
                    <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A18B68] dark:text-[#C5B08B]" />
                    <input
                      id="attendees"
                      type="number"
                      required
                      min={1}
                      max={selectedHall?.capacity ?? 10000}
                      value={attendees}
                      onChange={(e) => setAttendees(e.target.value)}
                      className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#242522] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="startTime" className={labelClassName}>
                    Start Time
                  </label>
                  <input
                    id="startTime"
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label htmlFor="endTime" className={labelClassName}>
                    End Time
                  </label>
                  <input
                    id="endTime"
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className={inputClassName}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="eventName" className={labelClassName}>
                    Event Name
                  </label>
                  <input
                    id="eventName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="e.g., Annual Community Cultural Gathering"
                    className={inputClassName}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="eventDescription" className={labelClassName}>
                    Event Description{" "}
                    <span className="normal-case tracking-normal text-[#9E998E]">(optional)</span>
                  </label>
                  <textarea
                    id="eventDescription"
                    rows={3}
                    maxLength={2000}
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    placeholder="Share setup needs, seating arrangement, or event details..."
                    className={inputClassName}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end border-t border-[#D9D2C5]/70 pt-5 dark:border-[#2E2F29]">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-[#242522] px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting</span>
                    </>
                  ) : (
                    <>
                      <CalendarPlus className="h-4 w-4" />
                      <span>Submit Booking Request</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Availability Sidebar */}
            <aside className="space-y-5">
              {hallId ? (
                <MonthlyAvailabilityCalendar
                  hallId={hallId}
                  selectedDate={bookingDate}
                  onSelectDate={setBookingDate}
                  dayAvailability={availability}
                  selectedStartTime={startTime}
                  selectedEndTime={endTime}
                  onSelectTimeSlot={(slotStart, slotEnd) => {
                    setStartTime(slotStart);
                    setEndTime(slotEnd);
                  }}
                />
              ) : null}

              {selectedHall ? (
                <div className="overflow-hidden rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
                  <HallImage
                    src={selectedHall.imageUrl}
                    alt={`${selectedHall.name} venue`}
                    className="h-44 w-full object-cover"
                  />
                  <div className="p-5">
                    <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#A18B68] dark:text-[#C5B08B]">
                      {selectedHall.hallType}
                    </p>
                    <p className="mt-1 font-serif text-xl text-[#242522] dark:text-[#F3F0E9]">
                      {selectedHall.name}
                    </p>
                    <p className="mt-1 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                      Up to {selectedHall.capacity} guests
                      {selectedHall.hourlyRate !== null
                        ? ` · ${selectedHall.hourlyRate.toLocaleString()} / hr`
                        : ""}
                    </p>
                    {selectedHall.facilities.length > 0 ? (
                      <p className="mt-2.5 text-xs text-[#5C5850] dark:text-[#B8B2A6]">
                        {selectedHall.facilities.slice(0, 3).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-5 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
                <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                  Day Availability
                </h2>
                <p className="mt-0.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                  {selectedHall?.name} · {formatDate(bookingDate)}
                </p>

                {loadingAvail ? (
                  <p className="mt-4 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                    Checking slots...
                  </p>
                ) : availability && availability.unavailableSlots.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {availability.unavailableSlots.map((slot, idx) => (
                      <li
                        key={`${slot.type}-${slot.startTime}-${idx}`}
                        className="rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/70 p-3 text-xs dark:border-[#2E2F29] dark:bg-[#151613]"
                      >
                        <div className="flex items-center gap-1.5 font-medium text-[#242522] dark:text-[#F3F0E9]">
                          {slot.type === "maintenance" ? (
                            <Wrench className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                          )}
                          <span>
                            {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                          </span>
                        </div>
                        <p className="mt-1 text-[#6E6A61] dark:text-[#9E998E]">
                          {slot.type === "maintenance"
                            ? `Maintenance: ${slot.reason}`
                            : "Reserved (Approved Booking)"}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-4 rounded-lg border border-[#3E6B52]/30 bg-[#3E6B52]/10 p-3 text-xs font-medium text-[#2D523D] dark:border-[#7BB694]/30 dark:bg-[#7BB694]/10 dark:text-[#A8D5BA]">
                    No approved bookings or maintenance blocks on this date.
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#A18B68]/30 bg-[#FAF8F4] p-5 text-xs leading-relaxed text-[#5C5850] dark:border-[#C5B08B]/25 dark:bg-[#1E1F1B] dark:text-[#B8B2A6]">
                <div className="mb-1.5 flex items-center gap-1.5 font-medium text-[#242522] dark:text-[#F3F0E9]">
                  <Info className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                  <span>How booking approval works</span>
                </div>
                <p>
                  New requests start as <strong className="font-medium">Pending</strong>. Pending
                  requests do not reserve the hall until reviewed and approved by a facility
                  administrator.
                </p>
              </div>
            </aside>
          </div>
        )
      ) : null}
    </div>
  );
}
