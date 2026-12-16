import { Calendar, Check, Clock, Mail, Users, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import { adminApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime } from "../lib/format";
import type { Booking, BookingStatus, Hall } from "../types/api";

const STATUS_FILTERS: { label: string; value: BookingStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "Cancelled", value: "cancelled" },
];

export function AdminBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [halls, setHalls] = useState<Hall[]>([]);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [hallFilter, setHallFilter] = useState<string>("");
  const [dateFilter, setDateFilter] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [processingId, setProcessingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bookingsData, hallsData] = await Promise.all([
        adminApi.listBookings({
          status: statusFilter === "all" ? undefined : statusFilter,
          hall_id: hallFilter ? Number(hallFilter) : undefined,
          date: dateFilter || undefined,
        }),
        hallsApi.list(),
      ]);
      setBookings(bookingsData);
      setHalls(hallsData);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load booking requests"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, hallFilter, dateFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleReview = async (id: number, status: "approved" | "rejected") => {
    setProcessingId(id);
    const note = notesById[id]?.trim();
    try {
      await adminApi.reviewBooking(id, {
        status,
        adminNotes: note ? note : null,
      });
      showToast(
        status === "approved" ? "Booking approved" : "Booking rejected",
        "success",
      );
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Action failed"), "error");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Booking Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Filter, review, approve, or reject community hall booking requests.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab.value
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={hallFilter}
            onChange={(e) => setHallFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="">All halls</option>
            {halls.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          />

          {hallFilter || dateFilter ? (
            <button
              type="button"
              onClick={() => {
                setHallFilter("");
                setDateFilter("");
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {loading ? <LoadingSpinner label="Loading bookings..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

      {!loading && !error ? (
        bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No booking requests match the current filters.
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const busy = processingId === booking.id;
              return (
                <article
                  key={booking.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-base font-bold text-slate-900">
                          {booking.eventName}
                        </h2>
                        <StatusBadge status={booking.status} />
                        <span className="text-xs text-slate-400">#{booking.id}</span>
                      </div>

                      {booking.eventDescription ? (
                        <p className="text-sm text-slate-600">
                          {booking.eventDescription}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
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
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {booking.memberName} ({booking.memberEmail})
                        </span>
                      </div>

                      {booking.adminNotes && booking.status !== "pending" ? (
                        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                          <span className="font-semibold">Admin note: </span>
                          {booking.adminNotes}
                        </p>
                      ) : null}
                    </div>

                    {booking.status === "pending" ? (
                      <div className="flex w-full flex-col gap-2.5 lg:w-72 lg:shrink-0">
                        <input
                          type="text"
                          placeholder="Optional admin note..."
                          maxLength={1000}
                          value={notesById[booking.id] ?? ""}
                          onChange={(e) =>
                            setNotesById((prev) => ({
                              ...prev,
                              [booking.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleReview(booking.id, "approved")}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleReview(booking.id, "rejected")}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : null}
    </div>
  );
}
