import {
  Ban,
  Calendar,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import { bookingsApi, getApiErrorMessage } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { Booking, BookingStatus, BookingTimelineEvent } from "../types/api";

const FILTER_TABS: { label: string; value: BookingStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "Cancelled", value: "cancelled" },
];

type TimeScope = "all" | "upcoming" | "past";

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [timeScope, setTimeScope] = useState<TimeScope>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedTimelineId, setExpandedTimelineId] = useState<number | null>(null);
  const [timelineById, setTimelineById] = useState<
    Record<number, BookingTimelineEvent[]>
  >({});
  const [loadingTimelineId, setLoadingTimelineId] = useState<number | null>(null);

  const [cancelTargetId, setCancelTargetId] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [submittingCancel, setSubmittingCancel] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.myBookings(
        statusFilter === "all" ? undefined : statusFilter,
      );
      setBookings(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load your bookings"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const today = getTodayInputDate();

  const visibleBookings = useMemo(() => {
    if (timeScope === "upcoming") {
      return bookings.filter((b) => b.bookingDate >= today);
    }
    if (timeScope === "past") {
      return bookings.filter((b) => b.bookingDate < today);
    }
    return bookings;
  }, [bookings, timeScope, today]);

  const handleToggleTimeline = async (bookingId: number) => {
    if (expandedTimelineId === bookingId) {
      setExpandedTimelineId(null);
      return;
    }
    setExpandedTimelineId(bookingId);
    if (timelineById[bookingId]) return;

    setLoadingTimelineId(bookingId);
    try {
      const res = await bookingsApi.timeline(bookingId);
      setTimelineById((prev) => ({ ...prev, [bookingId]: res.events }));
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to load booking timeline"), "error");
    } finally {
      setLoadingTimelineId(null);
    }
  };

  const handleRequestCancellation = async (e: FormEvent, bookingId: number) => {
    e.preventDefault();
    if (cancelReason.trim().length < 3) {
      showToast("Please provide a brief cancellation reason (at least 3 characters).", "error");
      return;
    }

    setSubmittingCancel(true);
    try {
      await bookingsApi.requestCancellation(bookingId, cancelReason.trim());
      showToast("Cancellation request submitted for administrator review.", "success");
      setCancelTargetId(null);
      setCancelReason("");
      setTimelineById((prev) => {
        const next = { ...prev };
        delete next[bookingId];
        return next;
      });
      await loadBookings();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to submit cancellation request"), "error");
    } finally {
      setSubmittingCancel(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9D2C5] pb-6 sm:flex-row sm:items-end dark:border-[#2E2F29]">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
            Reservation Ledger
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
            My Bookings
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6A61] dark:text-[#9E998E]">
            Track upcoming and past reservations, inspect status timelines, or request
            cancellations.
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#242522] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>New Request</span>
        </Link>
      </div>

      {/* Time Scope + Status Filter Tabs */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { label: "All Dates", value: "all" },
              { label: "Upcoming", value: "upcoming" },
              { label: "Past", value: "past" },
            ] as const
          ).map((scope) => (
            <button
              key={scope.value}
              type="button"
              onClick={() => setTimeScope(scope.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                timeScope === scope.value
                  ? "bg-[#A18B68] text-[#FAF8F4] dark:bg-[#C5B08B] dark:text-[#151613]"
                  : "border border-[#D9D2C5] bg-[#FAF8F4] text-[#5C5850] hover:border-[#A18B68] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#B8B2A6]"
              }`}
            >
              {scope.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                statusFilter === tab.value
                  ? "bg-[#242522] text-[#F3F0E9] dark:bg-[#F3F0E9] dark:text-[#151613]"
                  : "border border-[#D9D2C5] bg-[#FAF8F4] text-[#5C5850] hover:border-[#A18B68] hover:text-[#242522] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#B8B2A6] dark:hover:text-[#F3F0E9]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? <LoadingSpinner label="Loading booking history..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadBookings} /> : null}

      {!loading && !error ? (
        visibleBookings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D9D2C5] bg-[#FAF8F4] p-12 text-center dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
            <p className="text-sm text-[#6E6A61] dark:text-[#9E998E]">
              No bookings found{statusFilter !== "all" ? ` with status "${statusFilter}"` : ""}.
            </p>
            <Link
              to="/book"
              className="link-underline mt-3 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[#242522] dark:text-[#C5B08B]"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Book a hall</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleBookings.map((booking) => {
              const canRequestCancel =
                (booking.status === "pending" || booking.status === "approved") &&
                booking.cancellationStatus !== "pending" &&
                booking.bookingDate >= today;
              const isTimelineOpen = expandedTimelineId === booking.id;
              const timelineEvents = timelineById[booking.id];
              const isCancelFormOpen = cancelTargetId === booking.id;

              return (
                <article
                  key={booking.id}
                  className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:hover:border-[#C5B08B]/40"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                          {booking.eventName}
                        </h2>
                        <StatusBadge status={booking.status} />
                        {booking.cancellationStatus === "pending" ? (
                          <span className="rounded-full border border-[#9A6B2F]/40 bg-[#9A6B2F]/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#6B481B] dark:border-[#D4A663]/40 dark:text-[#E8C78E]">
                            Cancellation Pending Review
                          </span>
                        ) : booking.cancellationStatus === "rejected" ? (
                          <span className="rounded-full border border-[#8C3B3B]/35 bg-[#8C3B3B]/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#742B2B] dark:border-[#D98282]/35 dark:text-[#EBB3B3]">
                            Cancellation Declined
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#5C5850] dark:text-[#B8B2A6]">
                        <MapPin className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        <span>
                          {booking.hallName ?? `Hall #${booking.hallId}`}
                          {booking.hallLocation ? ` — ${booking.hallLocation}` : ""}
                        </span>
                      </p>
                    </div>
                    <span className="text-xs font-medium tracking-wider text-[#9E998E]">
                      Request #{booking.id}
                    </span>
                  </div>

                  {booking.eventDescription ? (
                    <p className="mt-3 text-sm leading-relaxed text-[#5C5850] dark:text-[#B8B2A6]">
                      {booking.eventDescription}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#D9D2C5]/70 pt-3.5 dark:border-[#2E2F29]">
                    <div className="flex flex-wrap gap-5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        {formatDate(booking.bookingDate)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        {booking.attendees} attendees
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleTimeline(booking.id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D2C5] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#242522] transition-colors hover:border-[#A18B68] dark:border-[#383932] dark:text-[#F3F0E9]"
                      >
                        <span>Timeline</span>
                        {isTimelineOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {canRequestCancel ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelTargetId(isCancelFormOpen ? null : booking.id);
                            setCancelReason("");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#8C3B3B]/35 bg-[#8C3B3B]/10 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#742B2B] transition-colors hover:bg-[#8C3B3B]/20 dark:border-[#D98282]/35 dark:text-[#EBB3B3]"
                        >
                          <Ban className="h-3 w-3" />
                          <span>Request Cancellation</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {booking.adminNotes ? (
                    <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#D9D2C5]/70 bg-[#F3F0E9]/70 px-4 py-3 text-xs text-[#5C5850] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#B8B2A6]">
                      <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A18B68] dark:text-[#C5B08B]" />
                      <div>
                        <span className="font-medium text-[#242522] dark:text-[#F3F0E9]">
                          Admin note:{" "}
                        </span>
                        {booking.adminNotes}
                      </div>
                    </div>
                  ) : null}

                  {/* Cancellation Request Form */}
                  {isCancelFormOpen ? (
                    <form
                      onSubmit={(e) => void handleRequestCancellation(e, booking.id)}
                      className="mt-4 space-y-3 rounded-lg border border-[#8C3B3B]/30 bg-[#8C3B3B]/5 p-4 dark:border-[#D98282]/30 dark:bg-[#D98282]/10"
                    >
                      <label
                        htmlFor={`cancel-reason-${booking.id}`}
                        className="block text-xs font-medium uppercase tracking-[0.12em] text-[#6E2626] dark:text-[#F2C6C6]"
                      >
                        Reason for cancellation request
                      </label>
                      <textarea
                        id={`cancel-reason-${booking.id}`}
                        required
                        minLength={3}
                        maxLength={500}
                        rows={2}
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Share why you need to cancel this reservation..."
                        className="w-full rounded-lg border border-[#8C3B3B]/30 bg-[#FAF8F4] px-3 py-2 text-xs text-[#242522] placeholder:text-[#9E998E] focus:border-[#8C3B3B] focus:outline-none dark:border-[#D98282]/40 dark:bg-[#151613] dark:text-[#F3F0E9]"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setCancelTargetId(null)}
                          className="rounded-full border border-[#D9D2C5] px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#242522] dark:border-[#383932] dark:text-[#F3F0E9]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submittingCancel}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#8C3B3B] px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#FAF8F4] hover:bg-[#752F2F] disabled:opacity-60"
                        >
                          {submittingCancel ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : null}
                          <span>Submit Request</span>
                        </button>
                      </div>
                    </form>
                  ) : null}

                  {/* Booking Status Timeline */}
                  {isTimelineOpen ? (
                    <div className="mt-4 rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/60 p-4 dark:border-[#2E2F29] dark:bg-[#151613]">
                      <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[#A18B68] dark:text-[#C5B08B]">
                        Status Timeline
                      </p>
                      {loadingTimelineId === booking.id ? (
                        <p className="text-xs text-[#6E6A61] dark:text-[#9E998E]">
                          Loading timeline...
                        </p>
                      ) : timelineEvents && timelineEvents.length > 0 ? (
                        <ol className="space-y-3 border-l border-[#D9D2C5] pl-4 dark:border-[#2E2F29]">
                          {timelineEvents.map((ev, evIdx) => (
                            <li key={`${ev.event}-${evIdx}`} className="relative">
                              <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border border-[#A18B68] bg-[#FAF8F4] dark:border-[#C5B08B] dark:bg-[#1E1F1B]" />
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="text-xs font-medium text-[#242522] dark:text-[#F3F0E9]">
                                  {ev.label}
                                </p>
                                <span className="text-[11px] text-[#6E6A61] dark:text-[#9E998E]">
                                  {new Date(ev.timestamp).toLocaleString()}
                                </span>
                              </div>
                              {ev.detail ? (
                                <p className="mt-0.5 text-xs text-[#5C5850] dark:text-[#B8B2A6]">
                                  {ev.detail}
                                </p>
                              ) : null}
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="text-xs text-[#6E6A61] dark:text-[#9E998E]">
                          No timeline events recorded.
                        </p>
                      )}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )
      ) : null}
    </div>
  );
}
