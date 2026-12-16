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
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Member Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Welcome back, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Check hall availability, submit booking requests, and track approval status.
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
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
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Total Requests</p>
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{bookings.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Pending Review</p>
                <Clock className="h-5 w-5 text-amber-500" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{pendingCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Approved</p>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{approvedCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Declined / Cancelled</p>
                <XCircle className="h-5 w-5 text-rose-500" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{rejectedCount}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Upcoming Bookings */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Upcoming Bookings</h2>
                <Link
                  to="/bookings"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  <span>View all</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {upcomingBookings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                  <p className="text-sm font-medium text-slate-600">
                    No upcoming bookings yet.
                  </p>
                  <Link
                    to="/book"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    <span>Request a hall</span>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {upcomingBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {booking.eventName}
                        </p>
                        <p className="mt-0.5 text-sm text-slate-600">
                          {booking.hallName ?? `Hall #${booking.hallId}`} •{" "}
                          {formatDate(booking.bookingDate)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatTime(booking.startTime)} – {formatTime(booking.endTime)} •{" "}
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
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Community Halls</h2>
                <Link
                  to="/halls"
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  Browse
                </Link>
              </div>

              {halls.length === 0 ? (
                <p className="text-sm text-slate-500">No active halls available.</p>
              ) : (
                <div className="space-y-3">
                  {halls.map((hall) => (
                    <div
                      key={hall.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 shrink-0 text-blue-600" />
                          <h3 className="font-semibold text-slate-900">{hall.name}</h3>
                        </div>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span>{hall.location}</span>
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          Up to {hall.capacity}
                        </span>
                        <Link
                          to={`/book?hallId=${hall.id}`}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                          Book hall →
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
