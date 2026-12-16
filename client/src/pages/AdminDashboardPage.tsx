import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import { adminApi, getApiErrorMessage } from "../lib/api";
import { formatDate, formatTime } from "../lib/format";
import type { Booking, HallBlock } from "../types/api";

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blocks, setBlocks] = useState<HallBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bookingsData, blocksData] = await Promise.all([
        adminApi.listBookings(),
        adminApi.listBlocks(),
      ]);
      setBookings(bookingsData);
      setBlocks(blocksData);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load admin dashboard"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleReview = async (id: number, status: "approved" | "rejected") => {
    setProcessingId(id);
    try {
      await adminApi.reviewBooking(id, { status });
      showToast(
        status === "approved" ? "Booking approved" : "Booking rejected",
        "success",
      );
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to update booking"), "error");
    } finally {
      setProcessingId(null);
    }
  };

  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const approvedCount = bookings.filter((b) => b.status === "approved").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Admin Console
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Facility Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review booking requests, prevent schedule conflicts, and manage hall maintenance.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/blocks"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Wrench className="h-4 w-4" />
            <span>Schedule Maintenance</span>
          </Link>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <ClipboardList className="h-4 w-4" />
            <span>All Bookings</span>
          </Link>
        </div>
      </div>

      {loading ? <LoadingSpinner label="Loading admin overview..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

      {!loading && !error ? (
        <>
          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Pending Requests</p>
                <Clock className="h-5 w-5 text-amber-500" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">
                {pendingBookings.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Approved Bookings</p>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{approvedCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Total Requests</p>
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{bookings.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Maintenance Blocks</p>
                <Wrench className="h-5 w-5 text-slate-500" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{blocks.length}</p>
            </div>
          </div>

          {/* Pending Requests Queue */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Pending Approval Queue
                </h2>
                <p className="text-xs text-slate-500">
                  Requests awaiting administrator review
                </p>
              </div>
              <Link
                to="/admin/bookings"
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                <span>Manage all</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {pendingBookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                All caught up! There are no pending booking requests.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingBookings.slice(0, 6).map((booking) => {
                  const busy = processingId === booking.id;
                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-900">
                            {booking.eventName}
                          </h3>
                          <StatusBadge status={booking.status} />
                        </div>
                        <p className="text-sm text-slate-600">
                          {booking.hallName ?? `Hall #${booking.hallId}`} •{" "}
                          {formatDate(booking.bookingDate)} •{" "}
                          {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                        </p>
                        <p className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span>
                            Requested by{" "}
                            <strong className="text-slate-700">
                              {booking.memberName ?? `User #${booking.userId}`}
                            </strong>{" "}
                            ({booking.memberEmail})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {booking.attendees} attendees
                          </span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReview(booking.id, "approved")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReview(booking.id, "rejected")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
