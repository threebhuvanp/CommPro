import { Calendar, Check, Clock, Mail, RotateCcw, Trash2, Users, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ConfirmDialog } from "../components/ConfirmDialog";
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
  const reducedMotion = useReducedMotion();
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
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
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
      await loadData(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Action failed"), "error");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReviewCancellation = async (
    id: number,
    decision: "approved" | "rejected",
  ) => {
    setProcessingId(id);
    const note = notesById[id]?.trim();
    try {
      await adminApi.reviewCancellation(id, {
        decision,
        adminNotes: note ? note : null,
      });
      showToast(
        decision === "approved" ? "Cancellation approved" : "Cancellation declined",
        "success",
      );
      await loadData(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to review cancellation"), "error");
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (id: number): Promise<boolean> => {
    setDeletingId(id);
    try {
      await adminApi.deleteBooking(id);
      showToast("Booking deleted", "success");
      await loadData(false);
      return true;
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to delete booking"), "error");
      return false;
    } finally {
      setDeletingId(null);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const { deletedCount } = await adminApi.resetBookings();
      showToast(`${deletedCount} booking${deletedCount === 1 ? "" : "s"} removed`, "success");
      setResetDialogOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to reset bookings"), "error");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9D2C5] pb-6 sm:flex-row sm:items-end dark:border-[#2E2F29]">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
            Administration
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
            Booking Management
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6A61] dark:text-[#9E998E]">
            Filter, review, approve, or reject community hall booking requests.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setResetDialogOpen(true)}
          disabled={resetting || deletingId !== null}
          className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-[#8C3B3B]/35 bg-[#8C3B3B]/10 px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#742B2B] transition-colors hover:bg-[#8C3B3B]/20 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#D98282]/35 dark:text-[#EBB3B3] sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset All Bookings</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-4 lg:flex-row lg:items-center lg:justify-between dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                statusFilter === tab.value
                  ? "bg-[#242522] text-[#F3F0E9] dark:bg-[#C5B08B] dark:text-[#151613]"
                  : "border border-[#D9D2C5] bg-transparent text-[#5C5850] hover:border-[#A18B68] hover:text-[#242522] dark:border-[#383932] dark:text-[#B8B2A6] dark:hover:text-[#F3F0E9]"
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
            className="rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-1.5 text-xs font-medium text-[#242522] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9]"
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
            className="rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-1.5 text-xs font-medium text-[#242522] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9]"
          />

          {hallFilter || dateFilter ? (
            <button
              type="button"
              onClick={() => {
                setHallFilter("");
                setDateFilter("");
              }}
              className="link-underline text-xs font-medium uppercase tracking-[0.14em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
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
          <div className="rounded-xl border border-dashed border-[#D9D2C5] bg-[#FAF8F4] p-12 text-center text-sm text-[#6E6A61] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#9E998E]">
            No booking requests match the current filters.
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const busy = processingId === booking.id;
              return (
                <motion.article
                  key={booking.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.18 }}
                  className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:hover:border-[#C5B08B]/40"
                >
                  <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                          {booking.eventName}
                        </h2>
                        <StatusBadge status={booking.status} />
                        <span className="text-xs text-[#9E998E]">#{booking.id}</span>
                      </div>

                      {booking.eventDescription ? (
                        <p className="text-sm leading-relaxed text-[#5C5850] dark:text-[#B8B2A6]">
                          {booking.eventDescription}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap gap-4 text-xs text-[#6E6A61] dark:text-[#9E998E]">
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
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                          {booking.memberName} ({booking.memberEmail})
                        </span>
                      </div>

                      {booking.adminNotes && booking.status !== "pending" ? (
                        <p className="rounded-lg border border-[#D9D2C5]/70 bg-[#F3F0E9]/70 px-3.5 py-2.5 text-xs text-[#5C5850] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#B8B2A6]">
                          <span className="font-medium text-[#242522] dark:text-[#F3F0E9]">
                            Admin note:{" "}
                          </span>
                          {booking.adminNotes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex w-full flex-col gap-2.5 lg:w-72 lg:shrink-0">
                      {booking.status === "pending" ? (
                        <>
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
                            className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-2 text-xs text-[#242522] placeholder:text-[#9E998E] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReview(booking.id, "approved")}
                              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2D523D] px-3 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#F3F0E9] transition-colors hover:bg-[#234030] disabled:opacity-60 dark:bg-[#3E6B52] dark:hover:bg-[#4C7F63]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReview(booking.id, "rejected")}
                              className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#8C3B3B]/35 bg-[#8C3B3B]/10 px-3 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#742B2B] transition-colors hover:bg-[#8C3B3B]/20 disabled:opacity-60 dark:border-[#D98282]/35 dark:text-[#EBB3B3]"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </>
                      ) : null}
                      {booking.cancellationStatus === "pending" ? (
                        <div className="space-y-2 rounded-lg border border-[#9A6B2F]/35 bg-[#9A6B2F]/10 p-3 text-xs dark:border-[#D4A663]/35 dark:bg-[#D4A663]/10">
                          <p className="font-medium uppercase tracking-[0.12em] text-[#6B481B] dark:text-[#E8C78E]">
                            Cancellation Requested
                          </p>
                          {booking.cancellationReason ? (
                            <p className="text-[#5C5850] dark:text-[#B8B2A6]">
                              “{booking.cancellationReason}”
                            </p>
                          ) : null}
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReviewCancellation(booking.id, "approved")}
                              className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[#2D523D] px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#F3F0E9] hover:bg-[#234030] disabled:opacity-60"
                            >
                              <Check className="h-3 w-3" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReviewCancellation(booking.id, "rejected")}
                              className="flex flex-1 items-center justify-center gap-1 rounded-full border border-[#8C3B3B]/35 bg-[#8C3B3B]/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#742B2B] hover:bg-[#8C3B3B]/20 disabled:opacity-60 dark:border-[#D98282]/35 dark:text-[#EBB3B3]"
                            >
                              <X className="h-3 w-3" />
                              <span>Decline</span>
                            </button>
                          </div>
                        </div>
                      ) : null}

                      <button
                        type="button"
                        disabled={busy || deletingId !== null || resetting}
                        onClick={() => setDeleteTarget(booking)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#8C3B3B]/30 px-3 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#8C3B3B] transition-colors hover:bg-[#8C3B3B]/10 disabled:opacity-50 dark:border-[#D98282]/30 dark:text-[#E59898] dark:hover:bg-[#D98282]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>
                          {deletingId === booking.id ? "Deleting..." : "Delete booking"}
                        </span>
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )
      ) : null}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete booking?"
        description={
          deleteTarget
            ? `Permanently delete “${deleteTarget.eventName}” (${deleteTarget.status})? The deletion will be recorded in the audit log.`
            : ""
        }
        confirmLabel="Delete booking"
        isSubmitting={deletingId !== null}
        onConfirm={async () => {
          if (deleteTarget) {
            const deleted = await handleDelete(deleteTarget.id);
            if (deleted) setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset all bookings?"
        description="This permanently removes every booking record, including pending, approved, rejected, and cancelled bookings. Users, halls, maintenance blocks, and existing audit history are preserved. This action cannot be undone."
        confirmLabel="Permanently reset bookings"
        requireTypedText="RESET BOOKINGS"
        isSubmitting={resetting}
        onConfirm={handleReset}
        onCancel={() => setResetDialogOpen(false)}
      />
    </div>
  );
}
