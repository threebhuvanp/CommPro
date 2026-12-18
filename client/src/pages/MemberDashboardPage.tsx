import {
  ArrowRight,
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { Reveal } from "../components/MotionPrimitives";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { bookingsApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { Booking, Hall } from "../types/api";

export function MemberDashboardPage() {
  const { user } = useAuth();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [hallsData, bookingsData] = await Promise.all([
        hallsApi.list(true),
        bookingsApi.myBookings(),
      ]);
      setHalls(hallsData);
      setBookings(bookingsData);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load dashboard data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const today = getTodayInputDate();
  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const approvedCount = bookings.filter((b) => b.status === "approved").length;
  const rejectedCount = bookings.filter(
    (b) => b.status === "rejected" || b.status === "cancelled",
  ).length;

  const upcomingBookings = bookings
    .filter(
      (b) =>
        b.bookingDate >= today &&
        (b.status === "approved" || b.status === "pending"),
    )
    .sort((a, b) => a.bookingDate.localeCompare(b.bookingDate))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-5 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:flex-row sm:items-center sm:p-8 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
            Member Portal
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
            Welcome back, {user?.fullName}
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6A61] dark:text-[#9E998E]">
            Check hall availability, submit reservation requests, and track approval status.
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#242522] px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>New Booking Request</span>
        </Link>
      </div>

      {loading ? <LoadingSpinner label="Loading your dashboard..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadDashboard} /> : null}

      {!loading && !error ? (
        <>
          {/* Summary Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total Requests", value: bookings.length, icon: Calendar },
              { label: "Pending Review", value: pendingCount, icon: Clock },
              { label: "Approved", value: approvedCount, icon: CheckCircle2 },
              { label: "Declined / Cancelled", value: rejectedCount, icon: XCircle },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <Reveal key={stat.label} delayMs={idx * 50}>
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

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Upcoming Bookings */}
            <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 lg:col-span-2 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
              <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
                <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                  Upcoming Bookings
                </h2>
                <Link
                  to="/bookings"
                  className="link-underline inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.16em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
                >
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {upcomingBookings.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#D9D2C5] bg-[#F3F0E9]/60 p-10 text-center dark:border-[#2E2F29] dark:bg-[#151613]">
                  <p className="text-sm text-[#6E6A61] dark:text-[#9E998E]">
                    No upcoming bookings yet.
                  </p>
                  <Link
                    to="/book"
                    className="link-underline mt-3 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[#242522] dark:text-[#C5B08B]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>Request a hall</span>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#D9D2C5]/70 dark:divide-[#2E2F29]">
                  {upcomingBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-serif text-lg text-[#242522] dark:text-[#F3F0E9]">
                          {booking.eventName}
                        </p>
                        <p className="mt-0.5 text-sm text-[#5C5850] dark:text-[#B8B2A6]">
                          {booking.hallName ?? `Hall #${booking.hallId}`} ·{" "}
                          {formatDate(booking.bookingDate)}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                          {formatTime(booking.startTime)} – {formatTime(booking.endTime)} ·{" "}
                          {booking.attendees} attendees
                        </p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Available Halls */}
            <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
              <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
                <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                  Community Halls
                </h2>
                <Link
                  to="/halls"
                  className="link-underline text-xs font-medium uppercase tracking-[0.16em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
                >
                  Browse
                </Link>
              </div>

              {halls.length === 0 ? (
                <p className="text-sm text-[#6E6A61] dark:text-[#9E998E]">
                  No active halls available.
                </p>
              ) : (
                <div className="space-y-3">
                  {halls.map((hall) => (
                    <div
                      key={hall.id}
                      className="rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/60 p-4 transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#151613] dark:hover:border-[#C5B08B]/40"
                    >
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 shrink-0 text-[#A18B68] dark:text-[#C5B08B]" />
                        <h3 className="font-serif text-lg text-[#242522] dark:text-[#F3F0E9]">
                          {hall.name}
                        </h3>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{hall.location}</span>
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs text-[#5C5850] dark:text-[#B8B2A6]">
                          <Users className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                          Up to {hall.capacity}
                        </span>
                        <Link
                          to={`/book?hallId=${hall.id}`}
                          className="link-underline text-xs font-medium uppercase tracking-[0.14em] text-[#242522] dark:text-[#C5B08B]"
                        >
                          Reserve →
                        </Link>
                      </div>
                    </div>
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
