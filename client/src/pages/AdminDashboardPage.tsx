import {
  ArrowRight,
  BarChart3,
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
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { DashboardSkeleton, ErrorBanner } from "../components/LoadingState";
import { DashboardCounter } from "../components/DashboardCounter";
import { Reveal } from "../components/MotionPrimitives";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import { adminApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime } from "../lib/format";
import type { Booking, Hall } from "../types/api";

export function AdminDashboardPage() {
  const reducedMotion = useReducedMotion();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [halls, setHalls] = useState<Hall[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const [bookingsData, hallsData] = await Promise.all([
        adminApi.listBookings(),
        hallsApi.list(),
      ]);
      setBookings(bookingsData);
      setHalls(hallsData);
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
      await loadData(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to update booking"), "error");
    } finally {
      setProcessingId(null);
    }
  };

  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const approvedCount = bookings.filter((b) => b.status === "approved").length;
  const rejectedCount = bookings.filter((b) => b.status === "rejected").length;
  const cancelledCount = bookings.filter((b) => b.status === "cancelled").length;

  const recentBookings = [...bookings]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const statusBreakdown = useMemo(() => {
    const total = Math.max(bookings.length, 1);
    return [
      {
        label: "Approved",
        count: approvedCount,
        pct: Math.round((approvedCount / total) * 100),
        barClass: "bg-[#3E6B52] dark:bg-[#7BB694]",
      },
      {
        label: "Pending",
        count: pendingBookings.length,
        pct: Math.round((pendingBookings.length / total) * 100),
        barClass: "bg-[#A18B68] dark:bg-[#C5B08B]",
      },
      {
        label: "Rejected",
        count: rejectedCount,
        pct: Math.round((rejectedCount / total) * 100),
        barClass: "bg-[#8C3B3B] dark:bg-[#D98282]",
      },
      {
        label: "Cancelled",
        count: cancelledCount,
        pct: Math.round((cancelledCount / total) * 100),
        barClass: "bg-[#8A857B] dark:bg-[#6E6A61]",
      },
    ];
  }, [bookings.length, approvedCount, pendingBookings.length, rejectedCount, cancelledCount]);

  const hallDemand = useMemo(() => {
    const counts = new Map<number, number>();
    for (const b of bookings) {
      counts.set(b.hallId, (counts.get(b.hallId) ?? 0) + 1);
    }
    const items = halls.map((h) => ({
      id: h.id,
      name: h.name,
      count: counts.get(h.id) ?? 0,
    }));
    const maxCount = Math.max(...items.map((i) => i.count), 1);
    return items
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
      .map((item) => ({
        ...item,
        pct: Math.round((item.count / maxCount) * 100),
      }));
  }, [halls, bookings]);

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
            Review booking requests, monitor venue utilization, and manage hall maintenance.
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

      {loading ? <DashboardSkeleton /> : null}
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
              { label: "Total Halls", value: halls.length, icon: Building2 },
              {
                label: "Active Venues",
                value: halls.filter((h) => h.isActive).length,
                icon: BarChart3,
              },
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
                      <DashboardCounter value={stat.value} />
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          {/* Analytics Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Reveal>
              <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
                <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
                  <div>
                    <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                      Reservation Distribution
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                      Breakdown across {bookings.length} total requests
                    </p>
                  </div>
                  <BarChart3 className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                </div>

                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  {/* Editorial SVG Approval Ring */}
                  <div className="flex shrink-0 flex-col items-center justify-center rounded-lg border border-[#D9D2C5]/70 bg-[#F3F0E9]/60 p-4 dark:border-[#2E2F29] dark:bg-[#151613]">
                    {(() => {
                      const reviewedTotal = approvedCount + rejectedCount;
                      const approvalRate =
                        reviewedTotal > 0
                          ? Math.round((approvedCount / reviewedTotal) * 100)
                          : 0;
                      const radius = 34;
                      const circumference = 2 * Math.PI * radius;
                      const dashOffset =
                        circumference - (approvalRate / 100) * circumference;

                      return (
                        <>
                          <svg
                            width="88"
                            height="88"
                            viewBox="0 0 88 88"
                            className="-rotate-90"
                            role="img"
                            aria-label={`Approval rate ${approvalRate}%`}
                          >
                            <circle
                              cx="44"
                              cy="44"
                              r={radius}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="6"
                              className="text-[#EAE4D8] dark:text-[#262722]"
                            />
                            <circle
                              cx="44"
                              cy="44"
                              r={radius}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="6"
                              strokeDasharray={circumference}
                              strokeDashoffset={dashOffset}
                              style={{ transition: reducedMotion ? "none" : "stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                              strokeLinecap="round"
                              className="text-[#3E6B52] dark:text-[#7BB694]"
                            />
                          </svg>
                          <p className="mt-2 font-serif text-xl text-[#242522] dark:text-[#F3F0E9]">
                            {approvalRate}%
                          </p>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]">
                            Approval Rate
                          </p>
                        </>
                      );
                    })()}
                  </div>

                  <div className="flex-1 space-y-4">
                    {statusBreakdown.map((item) => (
                      <div key={item.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#242522] dark:text-[#F3F0E9]">
                            {item.label}
                          </span>
                          <span className="text-[#6E6A61] dark:text-[#9E998E]">
                            {item.count} ({bookings.length === 0 ? 0 : item.pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE4D8] dark:bg-[#151613]">
                          <motion.div
                            initial={reducedMotion ? false : { scaleX: 0 }}
                            animate={{ scaleX: bookings.length === 0 ? 0 : item.pct / 100 }}
                            transition={{ duration: reducedMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                            style={{ transformOrigin: "left", width: "100%" }}
                            className={`h-full rounded-full ${item.barClass}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </Reveal>

            <Reveal delayMs={80}>
              <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
                <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
                  <div>
                    <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                      Venue Demand
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                      Requests per architectural space
                    </p>
                  </div>
                  <Building2 className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                </div>

                {hallDemand.length === 0 ? (
                  <p className="text-xs text-[#6E6A61] dark:text-[#9E998E]">
                    No venue data available.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {hallDemand.map((item) => (
                      <div key={item.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <Link
                            to={`/halls/${item.id}`}
                            className="truncate font-medium text-[#242522] hover:text-[#A18B68] dark:text-[#F3F0E9] dark:hover:text-[#C5B08B]"
                          >
                            {item.name}
                          </Link>
                          <span className="shrink-0 text-[#6E6A61] dark:text-[#9E998E]">
                            {item.count} {item.count === 1 ? "request" : "requests"}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE4D8] dark:bg-[#151613]">
                          <motion.div
                            initial={reducedMotion ? false : { scaleX: 0 }}
                            animate={{ scaleX: item.count === 0 ? 0 : item.pct / 100 }}
                            transition={{ duration: reducedMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                            style={{ transformOrigin: "left", width: "100%" }}
                            className="h-full rounded-full bg-[#A18B68] dark:bg-[#C5B08B]"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </Reveal>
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
                <AnimatePresence initial={false}>
                {pendingBookings.slice(0, 6).map((booking) => {
                  const busy = processingId === booking.id;
                  return (
                    <motion.div
                      key={booking.id}
                      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
                      layout
                      transition={{ duration: reducedMotion ? 0 : 0.2 }}
                      className="flex flex-col justify-between gap-4 rounded-md py-4 transition-colors hover:bg-[#F3F0E9]/70 first:pt-0 last:pb-0 md:flex-row md:items-center dark:hover:bg-[#151613]/60"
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
                    </motion.div>
                  );
                })}
                </AnimatePresence>
              </div>
            )}
          </section>

          {/* Hall Management Overview + Recent Activity */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
              <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
                <div>
                  <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                    Hall Portfolio
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                    Active and inactive community venues
                  </p>
                </div>
                <Link
                  to="/halls"
                  className="link-underline text-xs font-medium uppercase tracking-[0.16em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
                >
                  Catalogue
                </Link>
              </div>
              <div className="divide-y divide-[#D9D2C5]/70 dark:divide-[#2E2F29]">
                {halls.map((hall, index) => (
                  <motion.div
                    key={hall.id}
                    initial={reducedMotion ? false : { opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.17, delay: reducedMotion ? 0 : index * 0.025 }}
                    className="flex items-center justify-between gap-3 rounded-md py-3.5 transition-colors hover:bg-[#F3F0E9]/70 first:pt-0 last:pb-0 dark:hover:bg-[#151613]/60"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/halls/${hall.id}`}
                        className="truncate font-serif text-base text-[#242522] hover:text-[#A18B68] dark:text-[#F3F0E9] dark:hover:text-[#C5B08B]"
                      >
                        {hall.name}
                      </Link>
                      <p className="truncate text-xs text-[#6E6A61] dark:text-[#9E998E]">
                        {hall.hallType} · Max {hall.capacity}
                        {hall.hourlyRate !== null
                          ? ` · ${hall.hourlyRate.toLocaleString()}/hr`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${
                        hall.isActive
                          ? "border-[#3E6B52]/35 bg-[#3E6B52]/10 text-[#2D523D] dark:border-[#7BB694]/35 dark:bg-[#7BB694]/10 dark:text-[#A8D5BA]"
                          : "border-[#D9D2C5] bg-[#EAE4D8]/60 text-[#6E6A61] dark:border-[#383932] dark:bg-[#262722] dark:text-[#9E998E]"
                      }`}
                    >
                      {hall.isActive ? "Active" : "Inactive"}
                    </span>
                  </motion.div>
                ))}
              </div>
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
                  {recentBookings.map((booking, index) => (
                    <motion.div
                      key={booking.id}
                      initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: reducedMotion ? 0 : 0.18, delay: reducedMotion ? 0 : index * 0.03 }}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md py-3.5 transition-colors hover:bg-[#F3F0E9]/70 first:pt-0 last:pb-0 dark:hover:bg-[#151613]/60"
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
                    </motion.div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
