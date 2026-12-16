import { CalendarPlus, Clock, Info, Loader2, Users, Wrench } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { useToast } from "../context/ToastContext";
import { bookingsApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { AvailabilityResponse, Hall } from "../types/api";

export function BookHallPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialHallId = Number(searchParams.get("hallId") || 0);
  const initialDate = searchParams.get("date") || getTodayInputDate();

  const [halls, setHalls] = useState<Hall[]>([]);
  const [loadingHalls, setLoadingHalls] = useState(true);
  const [hallsError, setHallsError] = useState<string | null>(null);

  const [hallId, setHallId] = useState<number>(initialHallId);
  const [bookingDate, setBookingDate] = useState<string>(initialDate);
  const [startTime, setStartTime] = useState<string>("10:00");
  const [endTime, setEndTime] = useState<string>("12:00");
  const [eventName, setEventName] = useState<string>("");
  const [eventDescription, setEventDescription] = useState<string>("");
  const [attendees, setAttendees] = useState<string>("50");

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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
      await bookingsApi.create({
        hallId,
        eventName: eventName.trim(),
        eventDescription: eventDescription.trim() ? eventDescription.trim() : null,
        bookingDate,
        startTime,
        endTime,
        attendees: parsedAttendees,
      });
      showToast("Booking request submitted for admin review!", "success");
      navigate("/bookings");
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to submit booking request");
      setSubmitError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Request a Hall Booking</h1>
        <p className="mt-1 text-sm text-slate-600">
          Submit a booking request. Reservations are confirmed once approved by an administrator.
        </p>
      </div>

      {loadingHalls ? <LoadingSpinner label="Loading available halls..." /> : null}
      {hallsError ? <ErrorBanner message={hallsError} onRetry={loadHalls} /> : null}

      {!loadingHalls && !hallsError ? (
        halls.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No active community halls are currently available for booking.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Booking Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
            >
              {submitError ? <ErrorBanner message={submitError} /> : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="hallId"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Community Hall
                  </label>
                  <select
                    id="hallId"
                    value={hallId}
                    onChange={(e) => setHallId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {halls.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} — {h.location} (Max {h.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bookingDate"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Booking Date
                  </label>
                  <input
                    id="bookingDate"
                    type="date"
                    required
                    min={getTodayInputDate()}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="attendees"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Expected Attendees{" "}
                    {selectedHall ? (
                      <span className="text-slate-400">
                        (max {selectedHall.capacity})
                      </span>
                    ) : null}
                  </label>
                  <div className="relative">
                    <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="attendees"
                      type="number"
                      required
                      min={1}
                      max={selectedHall?.capacity ?? 10000}
                      value={attendees}
                      onChange={(e) => setAttendees(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="startTime"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Start Time
                  </label>
                  <input
                    id="startTime"
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="endTime"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    End Time
                  </label>
                  <input
                    id="endTime"
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="eventName"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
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
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="eventDescription"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Event Description <span className="text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    id="eventDescription"
                    rows={3}
                    maxLength={2000}
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    placeholder="Share setup needs, seating arrangement, or event details..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting...</span>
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
            <aside className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">
                  Day Availability
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedHall?.name} • {formatDate(bookingDate)}
                </p>

                {loadingAvail ? (
                  <p className="mt-4 text-xs text-slate-500">Checking slots...</p>
                ) : availability && availability.unavailableSlots.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {availability.unavailableSlots.map((slot, idx) => (
                      <li
                        key={`${slot.type}-${slot.startTime}-${idx}`}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                          {slot.type === "maintenance" ? (
                            <Wrench className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-blue-600" />
                          )}
                          <span>
                            {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">
                          {slot.type === "maintenance"
                            ? `Maintenance: ${slot.reason}`
                            : "Reserved (Approved Booking)"}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                    No approved bookings or maintenance blocks on this date.
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 text-xs leading-relaxed text-blue-900">
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold">
                  <Info className="h-4 w-4 text-blue-600" />
                  <span>How booking approval works</span>
                </div>
                <p>
                  New requests start as <strong>Pending</strong>. Pending requests do not
                  reserve the hall until reviewed and approved by a facility administrator.
                </p>
              </div>
            </aside>
          </div>
        )
      ) : null}
    </div>
  );
}
