import { Calendar, CalendarPlus, Clock, MapPin, MessageSquare, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { bookingsApi, getApiErrorMessage } from "../lib/api";
import { formatDate, formatTime } from "../lib/format";
import type { Booking, BookingStatus } from "../types/api";

const FILTER_TABS: { label: string; value: BookingStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "Cancelled", value: "cancelled" },
];

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
            Track your pending, approved, rejected, and cancelled reservation requests.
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

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
              statusFilter === tab.value
                ? "bg-[#242522] text-[#F3F0E9] dark:bg-[#C5B08B] dark:text-[#151613]"
                : "border border-[#D9D2C5] bg-[#FAF8F4] text-[#5C5850] hover:border-[#A18B68] hover:text-[#242522] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#B8B2A6] dark:hover:text-[#F3F0E9]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner label="Loading booking history..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadBookings} /> : null}

      {!loading && !error ? (
        bookings.length === 0 ? (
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
            {bookings.map((booking) => (
              <article
                key={booking.id}
                className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:hover:border-[#C5B08B]/40"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                        {booking.eventName}
                      </h2>
                      <StatusBadge status={booking.status} />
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

                <div className="mt-4 flex flex-wrap gap-5 border-t border-[#D9D2C5]/70 pt-3.5 text-xs text-[#6E6A61] dark:border-[#2E2F29] dark:text-[#9E998E]">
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
              </article>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}
