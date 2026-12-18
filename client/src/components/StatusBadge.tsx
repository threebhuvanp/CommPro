import type { BookingStatus } from "../types/api";

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending:
    "border-[#A18B68]/40 bg-[#A18B68]/10 text-[#7A6648] dark:border-[#C5B08B]/40 dark:bg-[#C5B08B]/10 dark:text-[#D9C7A3]",
  approved:
    "border-[#3E6B52]/35 bg-[#3E6B52]/10 text-[#2D523D] dark:border-[#7BB694]/35 dark:bg-[#7BB694]/10 dark:text-[#A8D5BA]",
  rejected:
    "border-[#8C3B3B]/35 bg-[#8C3B3B]/10 text-[#742B2B] dark:border-[#D98282]/35 dark:bg-[#D98282]/10 dark:text-[#EBB3B3]",
  cancelled:
    "border-[#D9D2C5] bg-[#EAE4D8]/60 text-[#5C5850] dark:border-[#383932] dark:bg-[#262722] dark:text-[#A39E93]",
};

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-200 ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
