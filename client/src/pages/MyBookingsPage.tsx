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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your pending, approved, rejected, and cancelled booking requests.
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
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
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              statusFilter === tab.value
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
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
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              No bookings found{statusFilter !== "all" ? ` with status "${statusFilter}"` : ""}.
            </p>
            <Link
              to="/book"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Book a hall</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <article
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-bold text-slate-900">
                        {booking.eventName}
                      </h2>
                      <StatusBadge status={booking.status} />
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <span>
                        {booking.hallName ?? `Hall #${booking.hallId}`}
                        {booking.hallLocation ? ` — ${booking.hallLocation}` : ""}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-400">
                    Request #{booking.id}
                  </span>
                </div>

                {booking.eventDescription ? (
                  <p className="mt-3 text-sm text-slate-600">
                    {booking.eventDescription}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {formatDate(booking.bookingDate)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {booking.attendees} attendees
                  </span>
                </div>

                {booking.adminNotes ? (
                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                    <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <div>
                      <span className="font-semibold">Admin note: </span>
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
