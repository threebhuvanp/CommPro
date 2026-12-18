import {
  ArrowRight,
  Building2,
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
import { Reveal } from "../components/MotionPrimitives";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import { adminApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime } from "../lib/format";
import type { Booking } from "../types/api";

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [hallCount, setHallCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bookingsData, hallsData] = await Promise.all([
        adminApi.listBookings(),
        hallsApi.list(),
      ]);
      setBookings(bookingsData);
      setHallCount(hallsData.length);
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
  const rejectedCount = bookings.filter((b) => b.status === "rejected").length;
  const recentBookings = [...bookings]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-5 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:flex-row sm:items-center sm:p-8 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
            Admin Console
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
            Facility Operations Overview
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6A61] dark:text-[#9E998E]">
            Review booking requests, prevent schedule conflicts, and manage hall maintenance.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/blocks"
            className="inline-flex items-center gap-2 rounded-full border border-[#D9D2C5] bg-transparent px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#242522] transition-colors hover:border-[#242522] dark:border-[#383932] dark:text-[#F3F0E9] dark:hover:border-[#C5B08B]"
          >
            <Wrench className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
            <span>Maintenance</span>
          </Link>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-2 rounded-full bg-[#242522] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>All Bookings</span>
          </Link>
        </div>
      </div>

      {loading ? <LoadingSpinner label="Loading admin overview..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

      {!loading && !error ? (
        <>
          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Pending Requests", value: pendingBookings.length, icon: Clock },
              { label: "Approved Bookings", value: approvedCount, icon: CheckCircle2 },
              { label: "Total Requests", value: bookings.length, icon: Calendar },
              { label: "Rejected Bookings", value: rejectedCount, icon: X },
              { label: "Total Halls", value: hallCount, icon: Building2 },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <Reveal key={stat.label} delayMs={idx * 45}>
                  <div className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-5 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]">
                        {stat.label}
                      </p>
                      <Icon className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                    </div>
                    <p className="mt-3 font-serif text-4xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                      {stat.value}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          {/* Pending Requests Queue */}
          <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
            <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
              <div>
                <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                  Pending Approval Queue
                </h2>
                <p className="mt-0.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                  Requests awaiting administrator review
                </p>
              </div>
              <Link
                to="/admin/bookings"
                className="link-underline inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.16em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
              >
                <span>Manage all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {pendingBookings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D9D2C5] bg-[#F3F0E9]/60 p-10 text-center text-sm text-[#6E6A61] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#9E998E]">
                All caught up! There are no pending booking requests.
              </div>
            ) : (
              <div className="divide-y divide-[#D9D2C5]/70 dark:divide-[#2E2F29]">
                {pendingBookings.slice(0, 6).map((booking) => {
                  const busy = processingId === booking.id;
                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-serif text-lg text-[#242522] dark:text-[#F3F0E9]">
                            {booking.eventName}
                          </h3>
                          <StatusBadge status={booking.status} />
                        </div>
                        <p className="text-sm text-[#5C5850] dark:text-[#B8B2A6]">
                          {booking.hallName ?? `Hall #${booking.hallId}`} ·{" "}
                          {formatDate(booking.bookingDate)} ·{" "}
                          {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                        </p>
                        <p className="flex flex-wrap items-center gap-3 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                          <span>
                            Requested by{" "}
                            <strong className="font-medium text-[#242522] dark:text-[#F3F0E9]">
                              {booking.memberName ?? `User #${booking.userId}`}
                            </strong>{" "}
                            ({booking.memberEmail})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                            {booking.attendees} attendees
                          </span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReview(booking.id, "approved")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#2D523D] px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#F3F0E9] transition-colors hover:bg-[#234030] disabled:opacity-60 dark:bg-[#3E6B52] dark:hover:bg-[#4C7F63]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReview(booking.id, "rejected")}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#8C3B3B]/35 bg-[#8C3B3B]/10 px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#742B2B] transition-colors hover:bg-[#8C3B3B]/20 disabled:opacity-60 dark:border-[#D98282]/35 dark:text-[#EBB3B3]"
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

          <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
            <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
              <div>
                <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                  Recent Booking Activity
                </h2>
                <p className="mt-0.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                  Latest requests across all halls
                </p>
              </div>
              <Link
                to="/admin/bookings"
                className="link-underline text-xs font-medium uppercase tracking-[0.16em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
              >
                View all
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#D9D2C5] p-6 text-center text-sm text-[#6E6A61] dark:border-[#2E2F29] dark:text-[#9E998E]">
                No booking activity yet.
              </p>
            ) : (
              <div className="divide-y divide-[#D9D2C5]/70 dark:divide-[#2E2F29]">
                {recentBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-serif text-base text-[#242522] dark:text-[#F3F0E9]">
                        {booking.eventName}
                      </p>
                      <p className="text-xs text-[#6E6A61] dark:text-[#9E998E]">
                        {booking.memberName ?? `User #${booking.userId}`} ·{" "}
                        {new Date(booking.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
