import {
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Heart,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  SlidersHorizontal,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { HallImage } from "../components/HallImage";
import { DashboardSkeleton, ErrorBanner } from "../components/LoadingState";
import { DashboardCounter } from "../components/DashboardCounter";
import { Reveal } from "../components/MotionPrimitives";
import { StatusBadge } from "../components/StatusBadge";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  bookingsApi,
  getApiErrorMessage,
  hallsApi,
  notificationsApi,
} from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { AppNotification, Booking, Hall } from "../types/api";

type NotificationFilter = "all" | "unread" | "bookings" | "cancellations";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HB";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function getNotificationCategoryLabel(type: string): string {
  if (type.startsWith("cancellation")) return "Cancellation";
  if (type.startsWith("booking")) return "Booking";
  return "Update";
}

export function MemberDashboardPage() {
  const reducedMotion = useReducedMotion();
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [halls, setHalls] = useState<Hall[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [favouriteHalls, setFavouriteHalls] = useState<Hall[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifFilter, setNotifFilter] = useState<NotificationFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(user?.fullName ?? "");
  const [profilePhone, setProfilePhone] = useState(user?.phone ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [hallsData, bookingsData, favsData, notifData] = await Promise.all([
        hallsApi.list(true),
        bookingsApi.myBookings(),
        hallsApi.listFavourites().catch(() => ({ hallIds: [], halls: [] })),
        notificationsApi.list().catch(() => ({ notifications: [], unreadCount: 0 })),
      ]);
      setHalls(hallsData);
      setBookings(bookingsData);
      setFavouriteHalls(favsData.halls);
      setNotifications(notifData.notifications);
      setUnreadCount(notifData.unreadCount);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load dashboard data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);

    if (profileName.trim().length < 2) {
      setProfileFeedback({
        type: "error",
        text: "Full name must be at least 2 characters.",
      });
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: profileName.trim(),
        phone: profilePhone.trim() ? profilePhone.trim() : null,
      });
      setProfileFeedback({ type: "success", text: "Profile details updated." });
      showToast("Profile updated", "success");
      setEditingProfile(false);
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to update profile");
      setProfileFeedback({ type: "error", text: msg });
      showToast(msg, "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTogglePreference = async (
    key: "notifyBookingUpdates" | "notifyCancellationUpdates",
    nextValue: boolean,
  ) => {
    setSavingPrefs(true);
    try {
      await updateProfile({ [key]: nextValue });
      showToast("Notification preference saved", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to update preference"), "error");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((c) => Math.max(c - 1, 0));
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to mark notification read"), "error");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to mark all notifications read"), "error");
    }
  };

  const today = getTodayInputDate();
  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const approvedCount = bookings.filter((b) => b.status === "approved").length;
  const rejectedCount = bookings.filter(
    (b) => b.status === "rejected" || b.status === "cancelled",
  ).length;

  const upcomingBookings = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.bookingDate >= today &&
            (b.status === "approved" || b.status === "pending"),
        )
        .sort((a, b) => a.bookingDate.localeCompare(b.bookingDate))
        .slice(0, 5),
    [bookings, today],
  );

  const nextReservation = upcomingBookings[0] ?? null;

  const recentActivity = useMemo(
    () =>
      [...bookings]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 4),
    [bookings],
  );

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (notifFilter === "unread") return !item.isRead;
      if (notifFilter === "bookings") return item.type.startsWith("booking");
      if (notifFilter === "cancellations") return item.type.startsWith("cancellation");
      return true;
    });
  }, [notifications, notifFilter]);

  return (
    <div className="space-y-8">
      {/* Welcome Banner & Quick Actions */}
      <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-8 lg:flex-row lg:items-center dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
        <div className="flex items-center gap-4">
          {user ? (
            <div
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#A18B68]/50 bg-[#242522] font-serif text-xl font-medium tracking-wider text-[#F3F0E9] dark:border-[#C5B08B]/50 dark:bg-[#C5B08B] dark:text-[#151613]"
            >
              {getInitials(user.fullName)}
            </div>
          ) : null}
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
              Personal Member Portal
            </p>
            <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
              Welcome back, {user?.fullName}
            </h1>
            <p className="mt-1 text-sm text-[#6E6A61] dark:text-[#9E998E]">
              Manage your reservations, preferences, and saved venues.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/halls"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D2C5] bg-transparent px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#242522] transition-colors hover:border-[#242522] dark:border-[#383932] dark:text-[#F3F0E9] dark:hover:border-[#C5B08B]"
          >
            <Building2 className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
            <span>Explore Venues</span>
          </Link>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D2C5] bg-transparent px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#242522] transition-colors hover:border-[#242522] dark:border-[#383932] dark:text-[#F3F0E9] dark:hover:border-[#C5B08B]"
          >
            <CalendarCheck className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
            <span>Reservations</span>
          </Link>
          <Link
            to="/book"
            className="inline-flex items-center gap-2 rounded-full bg-[#242522] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            <span>New Booking</span>
          </Link>
        </div>
      </div>

      {loading ? <DashboardSkeleton /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadDashboard} /> : null}

      {!loading && !error ? (
        <>
          {/* Highlighted Next Upcoming Reservation */}
          {nextReservation ? (
            <Reveal>
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#A18B68]/45 bg-[#FAF8F4] p-6 sm:flex-row sm:items-center dark:border-[#C5B08B]/35 dark:bg-[#1E1F1B]">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
                    Next Upcoming Reservation
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                      {nextReservation.eventName}
                    </h2>
                    <StatusBadge status={nextReservation.status} />
                  </div>
                  <p className="mt-1 text-sm text-[#5C5850] dark:text-[#B8B2A6]">
                    {nextReservation.hallName ?? `Hall #${nextReservation.hallId}`} ·{" "}
                    {formatDate(nextReservation.bookingDate)} ·{" "}
                    {formatTime(nextReservation.startTime)} –{" "}
                    {formatTime(nextReservation.endTime)}
                  </p>
                </div>
                <Link
                  to="/bookings"
                  className="link-underline inline-flex shrink-0 items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[#242522] dark:text-[#C5B08B]"
                >
                  <span>View Timeline</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Reveal>
          ) : null}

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
                      <DashboardCounter value={stat.value} />
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          {/* Two-Column Independent Stack Layout */}
          <div className="grid items-start gap-6 lg:grid-cols-3">
            {/* Left Column: Bookings, Activity, Saved Venues & Community Halls */}
            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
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
                      No upcoming bookings scheduled yet.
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
                    {upcomingBookings.map((booking, index) => (
                      <motion.div
                        key={booking.id}
                        initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : index * 0.035 }}
                        className="flex flex-col justify-between gap-3 rounded-md py-4 transition-colors hover:bg-[#F3F0E9]/60 first:pt-0 last:pb-0 sm:flex-row sm:items-center dark:hover:bg-[#151613]/60"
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
                            {formatTime(booking.startTime)} –{" "}
                            {formatTime(booking.endTime)} · {booking.attendees} attendees
                          </p>
                        </div>
                        <StatusBadge status={booking.status} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </section>

              {/* Recent Booking Activity */}
              <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
                <div className="mb-5 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
                  <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                    Recent Activity
                  </h2>
                  <Link
                    to="/bookings"
                    className="link-underline text-xs font-medium uppercase tracking-[0.16em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
                  >
                    Full History
                  </Link>
                </div>

                {recentActivity.length === 0 ? (
                  <p className="text-sm text-[#6E6A61] dark:text-[#9E998E]">
                    No booking activity recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#D9D2C5]/70 dark:divide-[#2E2F29]">
                    {recentActivity.map((item, index) => (
                      <motion.div
                        key={item.id}
                        initial={reducedMotion ? false : { opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: reducedMotion ? 0 : 0.18, delay: reducedMotion ? 0 : index * 0.035 }}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md py-3.5 transition-colors hover:bg-[#F3F0E9]/60 first:pt-0 last:pb-0 dark:hover:bg-[#151613]/60"
                      >
                        <div>
                          <p className="font-serif text-base text-[#242522] dark:text-[#F3F0E9]">
                            {item.eventName}
                          </p>
                          <p className="text-xs text-[#6E6A61] dark:text-[#9E998E]">
                            {item.hallName ?? `Hall #${item.hallId}`} · Updated{" "}
                            {new Date(item.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </section>

              {/* Saved Favourites + Community Halls */}
              <div className="grid gap-6 md:grid-cols-2">
                {/* Saved Favourites */}
                <motion.section
                  initial={reducedMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.22 }}
                  className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
                >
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
                          className="flex items-center gap-3 rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/60 p-3 transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#151613]"
                        >
                          <HallImage
                            src={hall.imageUrl}
                            alt={hall.name}
                            className="h-12 w-16 shrink-0 rounded-md object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/halls/${hall.id}`}
                              className="block truncate font-serif text-base text-[#242522] hover:text-[#A18B68] dark:text-[#F3F0E9] dark:hover:text-[#C5B08B]"
                            >
                              {hall.name}
                            </Link>
                            <p className="truncate text-xs text-[#6E6A61] dark:text-[#9E998E]">
                              Up to {hall.capacity} guests
                            </p>
                          </div>
                          <Link
                            to={`/book?hallId=${hall.id}`}
                            className="link-underline shrink-0 text-[11px] font-medium uppercase tracking-[0.14em] text-[#242522] dark:text-[#C5B08B]"
                          >
                            Reserve
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.section>

                {/* Available Halls */}
                <motion.section
                  initial={reducedMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.22, delay: reducedMotion ? 0 : 0.04 }}
                  className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
                >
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
                          className="rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/60 p-3.5 transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#151613] dark:hover:border-[#C5B08B]/40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <Building2 className="h-4 w-4 shrink-0 text-[#A18B68] dark:text-[#C5B08B]" />
                              <Link
                                to={`/halls/${hall.id}`}
                                className="truncate font-serif text-base text-[#242522] hover:text-[#A18B68] dark:text-[#F3F0E9] dark:hover:text-[#C5B08B]"
                              >
                                {hall.name}
                              </Link>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#5C5850] dark:text-[#B8B2A6]">
                              <Users className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                              {hall.capacity}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-xs text-[#6E6A61] dark:text-[#9E998E]">
                            <span className="flex min-w-0 items-center gap-1.5 truncate">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{hall.location}</span>
                            </span>
                            <Link
                              to={`/book?hallId=${hall.id}`}
                              className="link-underline shrink-0 font-medium uppercase tracking-[0.14em] text-[#242522] dark:text-[#C5B08B]"
                            >
                              Reserve →
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.section>
              </div>
            </div>

            {/* Right Column: Profile, Preferences & Notification Centre */}
            <div className="space-y-6">
              {user ? (
                <motion.section
                  initial={reducedMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.22 }}
                  className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
                >
                  <div className="mb-4 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-3 dark:border-[#2E2F29]">
                    <div className="flex items-center gap-3">
                      <div
                        aria-hidden="true"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#A18B68]/40 bg-[#F3F0E9] font-serif text-sm font-medium text-[#242522] dark:border-[#C5B08B]/40 dark:bg-[#151613] dark:text-[#F3F0E9]"
                      >
                        {getInitials(user.fullName)}
                      </div>
                      <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                        Member Profile
                      </h2>
                    </div>
                    {!editingProfile ? (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileName(user.fullName);
                          setProfilePhone(user.phone ?? "");
                          setProfileFeedback(null);
                          setEditingProfile(true);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                    ) : null}
                  </div>

                  {profileFeedback ? (
                    <div
                      role="status"
                      className={`mb-4 rounded-lg border px-3 py-2 text-xs ${
                        profileFeedback.type === "success"
                          ? "border-[#3E6B52]/30 bg-[#3E6B52]/10 text-[#2D523D] dark:border-[#7BB694]/30 dark:text-[#A8D5BA]"
                          : "border-[#8C3B3B]/30 bg-[#8C3B3B]/10 text-[#6E2626] dark:border-[#D98282]/30 dark:text-[#F2C6C6]"
                      }`}
                    >
                      {profileFeedback.text}
                    </div>
                  ) : null}

                  <AnimatePresence initial={false} mode="wait">
                  {editingProfile ? (
                    <motion.form
                      key="profile-edit"
                      initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: reducedMotion ? 0 : -3 }}
                      transition={{ duration: reducedMotion ? 0 : 0.16 }}
                      onSubmit={(e) => void handleSaveProfile(e)}
                      className="space-y-3"
                    >
                      <div>
                        <label
                          htmlFor="profile-name"
                          className="mb-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]"
                        >
                          Full Name
                        </label>
                        <input
                          id="profile-name"
                          type="text"
                          required
                          minLength={2}
                          maxLength={100}
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-2 text-xs text-[#242522] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="profile-phone"
                          className="mb-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]"
                        >
                          Phone Number
                        </label>
                        <input
                          id="profile-phone"
                          type="tel"
                          maxLength={20}
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="Optional (min 7 chars)"
                          className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-2 text-xs text-[#242522] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9]"
                        />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          disabled={savingProfile}
                          onClick={() => {
                            setEditingProfile(false);
                            setProfileFeedback(null);
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[#D9D2C5] px-3 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#242522] hover:border-[#242522] disabled:opacity-50 dark:border-[#383932] dark:text-[#F3F0E9]"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="submit"
                          disabled={savingProfile}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#242522] px-3 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#F3F0E9] hover:bg-[#3A3B36] disabled:opacity-60 dark:bg-[#C5B08B] dark:text-[#151613]"
                        >
                          {savingProfile ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          <span>Save</span>
                        </button>
                      </div>
                    </motion.form>
                  ) : (
                    <motion.div
                      key="profile-readonly"
                      initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: reducedMotion ? 0 : 0.16 }}
                      className="space-y-2.5 text-xs text-[#5C5850] dark:text-[#B8B2A6]"
                    >
                      <p className="font-serif text-lg text-[#242522] dark:text-[#F3F0E9]">
                        {user.fullName}
                      </p>
                      <p className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        <span className="truncate">{user.email}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        <span>{user.phone || "No phone provided"}</span>
                      </p>
                      <div className="flex items-center justify-between border-t border-[#D9D2C5]/60 pt-2.5 text-[11px] uppercase tracking-[0.14em] text-[#6E6A61] dark:border-[#2E2F29] dark:text-[#9E998E]">
                        <span>{user.role}</span>
                        <span>
                          Since{" "}
                          {new Date(user.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </motion.div>
                  )}
                  </AnimatePresence>
                </motion.section>
              ) : null}

              {/* Account Preferences */}
              {user ? (
                <motion.section
                  initial={reducedMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.22, delay: reducedMotion ? 0 : 0.04 }}
                  className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
                >
                  <div className="mb-4 flex items-center gap-2 border-b border-[#D9D2C5]/70 pb-3 dark:border-[#2E2F29]">
                    <SlidersHorizontal className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                    <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                      Preferences
                    </h2>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2.5">
                      <label className="flex cursor-pointer items-center justify-between gap-3 text-xs">
                        <span className="text-[#242522] dark:text-[#F3F0E9]">
                          Booking approval &amp; rejection alerts
                        </span>
                        <input
                          type="checkbox"
                          disabled={savingPrefs}
                          checked={user.notifyBookingUpdates ?? true}
                          onChange={(e) =>
                            void handleTogglePreference(
                              "notifyBookingUpdates",
                              e.target.checked,
                            )
                          }
                          className="h-4 w-4 accent-[#A18B68] dark:accent-[#C5B08B]"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between gap-3 text-xs">
                        <span className="text-[#242522] dark:text-[#F3F0E9]">
                          Cancellation review alerts
                        </span>
                        <input
                          type="checkbox"
                          disabled={savingPrefs}
                          checked={user.notifyCancellationUpdates ?? true}
                          onChange={(e) =>
                            void handleTogglePreference(
                              "notifyCancellationUpdates",
                              e.target.checked,
                            )
                          }
                          className="h-4 w-4 accent-[#A18B68] dark:accent-[#C5B08B]"
                        />
                      </label>
                    </div>

                    <div className="border-t border-[#D9D2C5]/60 pt-3 dark:border-[#2E2F29]">
                      <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[#6E6A61] dark:text-[#9E998E]">
                        Appearance Theme
                      </p>
                      <ThemeToggle variant="segmented" />
                    </div>
                  </div>
                </motion.section>
              ) : null}

              {/* Notification Centre */}
              <motion.section
                initial={reducedMotion ? false : { opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.22, delay: reducedMotion ? 0 : 0.08 }}
                className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
              >
                <div className="mb-4 flex items-center justify-between border-b border-[#D9D2C5]/70 pb-3 dark:border-[#2E2F29]">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                    <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                      Notification Centre
                    </h2>
                    {unreadCount > 0 ? (
                      <motion.span
                        key={unreadCount}
                        initial={reducedMotion ? false : { scale: 0.75, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: reducedMotion ? 0 : 0.18 }}
                        aria-label={`${unreadCount} unread notifications`}
                        className="rounded-full bg-[#A18B68] px-2 py-0.5 text-[10px] font-medium text-[#FAF8F4] dark:bg-[#C5B08B] dark:text-[#151613]"
                      >
                        {unreadCount}
                      </motion.span>
                    ) : null}
                  </div>
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => void handleMarkAllRead()}
                      className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B]"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Read all</span>
                    </button>
                  ) : null}
                </div>

                {/* Category Filter Pills */}
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {(
                    [
                      { label: "All", value: "all" },
                      { label: "Unread", value: "unread" },
                      { label: "Bookings", value: "bookings" },
                      { label: "Cancellations", value: "cancellations" },
                    ] as const
                  ).map((tab) => (
                    <motion.button
                      key={tab.value}
                      type="button"
                      onClick={() => setNotifFilter(tab.value)}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: "spring", stiffness: 420, damping: 26 }}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors ${
                        notifFilter === tab.value
                          ? "bg-[#242522] text-[#F3F0E9] dark:bg-[#C5B08B] dark:text-[#151613]"
                          : "border border-[#D9D2C5] text-[#5C5850] hover:border-[#A18B68] dark:border-[#2E2F29] dark:text-[#B8B2A6]"
                      }`}
                    >
                      {tab.label}
                    </motion.button>
                  ))}
                </div>

                {filteredNotifications.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#D9D2C5] bg-[#F3F0E9]/50 p-5 text-center text-xs text-[#6E6A61] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#9E998E]">
                    {notifFilter === "all"
                      ? "No booking notifications yet."
                      : `No ${notifFilter} notifications.`}
                  </p>
                ) : (
                  <ul className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    <AnimatePresence initial={false}>
                    {filteredNotifications.map((item) => (
                      <motion.li
                        key={item.id}
                        initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                        animate={{ opacity: item.isRead ? 0.76 : 1, y: 0 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
                        transition={{ duration: reducedMotion ? 0 : 0.16 }}
                        className={`rounded-lg border p-3 text-xs transition-all duration-300 ${
                          item.isRead
                            ? "border-[#D9D2C5]/60 bg-[#F3F0E9]/40 opacity-75 dark:border-[#2E2F29] dark:bg-[#151613]/60"
                            : "border-[#A18B68]/50 bg-[#F3F0E9]/90 dark:border-[#C5B08B]/40 dark:bg-[#151613]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <span className="inline-block rounded-full border border-[#D9D2C5] px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.14em] text-[#A18B68] dark:border-[#2E2F29] dark:text-[#C5B08B]">
                              {getNotificationCategoryLabel(item.type)}
                            </span>
                            <p className="font-medium text-[#242522] dark:text-[#F3F0E9]">
                              {item.title}
                            </p>
                          </div>
                          {!item.isRead ? (
                            <button
                              type="button"
                              onClick={() => void handleMarkRead(item.id)}
                              className="shrink-0 text-[10px] font-medium uppercase tracking-[0.12em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B]"
                            >
                              Mark read
                            </button>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[#5C5850] dark:text-[#B8B2A6]">
                          {item.message}
                        </p>
                        <p className="mt-1 text-[10px] text-[#6E6A61] dark:text-[#9E998E]">
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                      </motion.li>
                    ))}
                    </AnimatePresence>
                  </ul>
                )}
              </motion.section>
            </div>
          </div>

          {/* End Two-Column Independent Stack Layout */}
        </>
      ) : null}
    </div>
  );
}
