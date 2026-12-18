import { Calendar, Clock, Loader2, Wrench } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { useToast } from "../context/ToastContext";
import { adminApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { Hall, HallBlock } from "../types/api";

export function AdminBlocksPage() {
  const reducedMotion = useReducedMotion();
  const { showToast } = useToast();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [blocks, setBlocks] = useState<HallBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [hallId, setHallId] = useState<number>(1);
  const [blockDate, setBlockDate] = useState<string>(() => getTodayInputDate());
  const [startTime, setStartTime] = useState<string>("08:00");
  const [endTime, setEndTime] = useState<string>("12:00");
  const [reason, setReason] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const [hallsData, blocksData] = await Promise.all([
        hallsApi.list(),
        adminApi.listBlocks(),
      ]);
      setHalls(hallsData);
      setBlocks(blocksData);
      setHallId((prev) =>
        hallsData.length > 0 && !hallsData.some((h) => h.id === prev)
          ? hallsData[0]!.id
          : prev,
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load maintenance blocks"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (startTime >= endTime) {
      showToast("End time must be after start time", "error");
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.createBlock({
        hallId,
        blockDate,
        startTime,
        endTime,
        reason: reason.trim(),
      });
      showToast("Maintenance block scheduled", "success");
      setReason("");
      await loadData(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to create maintenance block"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClassName =
    "w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-2 text-sm text-[#242522] placeholder:text-[#9E998E] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]";

  const labelClassName =
    "mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]";

  return (
    <div className="space-y-8">
      <div className="border-b border-[#D9D2C5] pb-6 dark:border-[#2E2F29]">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
          Facility Stewardship
        </p>
        <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
          Maintenance Scheduling
        </h1>
        <p className="mt-1.5 text-sm text-[#6E6A61] dark:text-[#9E998E]">
          Block hall time slots for maintenance, repairs, or institutional events.
        </p>
      </div>

      {loading ? <LoadingSpinner label="Loading maintenance schedule..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

      {!loading && !error ? (
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Create Maintenance Block Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
          >
            <div className="flex items-center gap-2 border-b border-[#D9D2C5]/70 pb-3.5 dark:border-[#2E2F29]">
              <Wrench className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
              <h2 className="font-serif text-xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                Add Maintenance Block
              </h2>
            </div>

            <div>
              <label htmlFor="blockHallId" className={labelClassName}>
                Hall
              </label>
              <select
                id="blockHallId"
                value={hallId}
                onChange={(e) => setHallId(Number(e.target.value))}
                className={inputClassName}
              >
                {halls.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="blockDate" className={labelClassName}>
                Date
              </label>
              <input
                id="blockDate"
                type="date"
                required
                min={getTodayInputDate()}
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className={inputClassName}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="blockStart" className={labelClassName}>
                  Start Time
                </label>
                <input
                  id="blockStart"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label htmlFor="blockEnd" className={labelClassName}>
                  End Time
                </label>
                <input
                  id="blockEnd"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={inputClassName}
                />
              </div>
            </div>

            <div>
              <label htmlFor="reason" className={labelClassName}>
                Reason
              </label>
              <textarea
                id="reason"
                required
                minLength={2}
                maxLength={500}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., HVAC servicing and floor polishing"
                className={inputClassName}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242522] px-5 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] disabled:opacity-60 dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving</span>
                </>
              ) : (
                <span>Schedule Block</span>
              )}
            </button>
          </form>

          {/* Existing Blocks */}
          <section className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 lg:col-span-2 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
            <h2 className="mb-5 border-b border-[#D9D2C5]/70 pb-3.5 font-serif text-2xl font-normal text-[#242522] dark:border-[#2E2F29] dark:text-[#F3F0E9]">
              Scheduled Maintenance Blocks
            </h2>

            {blocks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D9D2C5] bg-[#F3F0E9]/60 p-10 text-center text-sm text-[#6E6A61] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#9E998E]">
                No maintenance blocks scheduled.
              </div>
            ) : (
              <div className="divide-y divide-[#D9D2C5]/70 dark:divide-[#2E2F29]">
                {blocks.map((block, index) => (
                  <motion.div
                    key={block.id}
                    initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.18, delay: reducedMotion ? 0 : index * 0.025 }}
                    className="flex flex-col justify-between gap-3 rounded-md py-4 transition-colors hover:bg-[#F3F0E9]/70 first:pt-0 last:pb-0 sm:flex-row sm:items-center dark:hover:bg-[#151613]/60"
                  >
                    <div>
                      <p className="font-serif text-lg text-[#242522] dark:text-[#F3F0E9]">
                        {block.hallName ?? `Hall #${block.hallId}`}
                      </p>
                      <p className="mt-0.5 text-sm text-[#5C5850] dark:text-[#B8B2A6]">
                        {block.reason}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5C5850] dark:text-[#B8B2A6]">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D2C5] bg-[#F3F0E9]/70 px-3 py-1 dark:border-[#2E2F29] dark:bg-[#151613]">
                        <Calendar className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        {formatDate(block.blockDate)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A18B68]/35 bg-[#A18B68]/10 px-3 py-1 text-[#7A6648] dark:border-[#C5B08B]/35 dark:bg-[#C5B08B]/10 dark:text-[#D9C7A3]">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTime(block.startTime)} – {formatTime(block.endTime)}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
