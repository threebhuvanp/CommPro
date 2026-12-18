import {
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Heart,
  Mail,
  MapPin,
  Phone,
  User as UserIcon,
  Users,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HallImage } from "../components/HallImage";
import { DashboardSkeleton, ErrorBanner } from "../components/LoadingState";
import { AnimatedCounter, Reveal } from "../components/MotionPrimitives";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { bookingsApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { Booking, Hall } from "../types/api";

export function MemberDashboardPage() {
  const { user } = useAuth();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [favouriteHalls, setFavouriteHalls] = useState<Hall[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [hallsData, bookingsData, favsData] = await Promise.all([
        hallsApi.list(true),
        bookingsApi.myBookings(),
        hallsApi.listFavourites().catch(() => ({ hallIds: [], halls: [] })),
      ]);
      setHalls(hallsData);
      setBookings(bookingsData);
      setFavouriteHalls(favsData.halls);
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

  const recentNotifications = [...bookings]
    .filter((b) => b.status !== "pending" || b.adminNotes)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);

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
            Check hall availability, manage saved venues, and track reservation approvals.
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

      {loading ? <DashboardSkeleton /> : null}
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
                      <AnimatedCounter value={stat.value} />
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          {/* Upcoming Bookings + Profile & Notifications */}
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

            {/* Member Profile & Recent Notifications */}
            <div className="space-y-6">
              {user ? (
                <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
                  <div className="mb-4 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-3 dark:border-[#2E2F29]">
                    <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                      Member Profile
                    </h2>
                    <UserIcon className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                  </div>
                  <div className="space-y-2.5 text-xs text-[#5C5850] dark:text-[#B8B2A6]">
                    <p className="font-serif text-lg text-[#242522] dark:text-[#F3F0E9]">
                      {user.fullName}
                    </p>
                    <p className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                      <span className="truncate">{user.email}</span>
                    </p>
                    {user.phone ? (
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        <span>{user.phone}</span>
                      </p>
                    ) : null}
                    <p className="pt-1 text-[11px] uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]">
                      Member since{" "}
                      {new Date(user.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </section>
              ) : null}

              <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
                <div className="mb-4 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-3 dark:border-[#2E2F29]">
                  <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                    Status Updates
                  </h2>
                  <Bell className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                </div>

                {recentNotifications.length === 0 ? (
                  <p className="text-xs text-[#6E6A61] dark:text-[#9E998E]">
                    No recent administrator updates yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {recentNotifications.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-lg border border-[#D9D2C5]/70 bg-[#F3F0E9]/60 p-3 text-xs dark:border-[#2E2F29] dark:bg-[#151613]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-[#242522] dark:text-[#F3F0E9]">
                            {item.eventName}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                        {item.adminNotes ? (
                          <p className="mt-1.5 text-[#5C5850] dark:text-[#B8B2A6]">
                            “{item.adminNotes}”
                          </p>
                        ) : (
                          <p className="mt-1 text-[#6E6A61] dark:text-[#9E998E]">
                            {formatDate(item.bookingDate)}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          {/* Saved Favourites + Community Halls */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Saved Favourites */}
            <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
              <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                  <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                    Saved Venues
                  </h2>
                </div>
                <Link
                  to="/halls"
                  className="link-underline text-xs font-medium uppercase tracking-[0.16em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
                >
                  Catalogue
                </Link>
              </div>

              {favouriteHalls.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#D9D2C5] bg-[#F3F0E9]/60 p-8 text-center dark:border-[#2E2F29] dark:bg-[#151613]">
                  <p className="text-sm text-[#6E6A61] dark:text-[#9E998E]">
                    You haven&apos;t saved any favourite venues yet.
                  </p>
                  <Link
                    to="/halls"
                    className="link-underline mt-2.5 inline-block text-xs font-medium uppercase tracking-[0.16em] text-[#242522] dark:text-[#C5B08B]"
                  >
                    Explore Venues
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {favouriteHalls.map((hall) => (
                    <div
                      key={hall.id}
                      className="flex items-center gap-4 rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/60 p-3 transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#151613]"
                    >
                      <HallImage
                        src={hall.imageUrl}
                        alt={hall.name}
                        className="h-14 w-20 shrink-0 rounded-md object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/halls/${hall.id}`}
                          className="truncate font-serif text-lg text-[#242522] hover:text-[#A18B68] dark:text-[#F3F0E9] dark:hover:text-[#C5B08B]"
                        >
                          {hall.name}
                        </Link>
                        <p className="truncate text-xs text-[#6E6A61] dark:text-[#9E998E]">
                          {hall.location} · Up to {hall.capacity}
                        </p>
                      </div>
                      <Link
                        to={`/book?hallId=${hall.id}`}
                        className="link-underline shrink-0 text-xs font-medium uppercase tracking-[0.14em] text-[#242522] dark:text-[#C5B08B]"
                      >
                        Reserve
                      </Link>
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
                  Browse All
                </Link>
              </div>

              {halls.length === 0 ? (
                <p className="text-sm text-[#6E6A61] dark:text-[#9E998E]">
                  No active halls available.
                </p>
              ) : (
                <div className="space-y-3">
                  {halls.slice(0, 4).map((hall) => (
                    <div
                      key={hall.id}
                      className="rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/60 p-4 transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#151613] dark:hover:border-[#C5B08B]/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 shrink-0 text-[#A18B68] dark:text-[#C5B08B]" />
                          <Link
                            to={`/halls/${hall.id}`}
                            className="font-serif text-lg text-[#242522] hover:text-[#A18B68] dark:text-[#F3F0E9] dark:hover:text-[#C5B08B]"
                          >
                            {hall.name}
                          </Link>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-[#5C5850] dark:text-[#B8B2A6]">
                          <Users className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                          {hall.capacity}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-[#6E6A61] dark:text-[#9E998E]">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" />
                          {hall.location}
                        </span>
                        <Link
                          to={`/book?hallId=${hall.id}`}
                          className="link-underline font-medium uppercase tracking-[0.14em] text-[#242522] dark:text-[#C5B08B]"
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
