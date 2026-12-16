import { Calendar, Clock, Loader2, Wrench } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { useToast } from "../context/ToastContext";
import { adminApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { Hall, HallBlock } from "../types/api";

export function AdminBlocksPage() {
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

  const loadData = useCallback(async () => {
    setLoading(true);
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
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to create maintenance block"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Maintenance Scheduling</h1>
        <p className="mt-1 text-sm text-slate-600">
          Block hall time slots for maintenance, repairs, or institutional events.
        </p>
      </div>

      {loading ? <LoadingSpinner label="Loading maintenance schedule..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

      {!loading && !error ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Create Maintenance Block Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">
                Add Maintenance Block
              </h2>
            </div>

            <div>
              <label
                htmlFor="blockHallId"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Hall
              </label>
              <select
                id="blockHallId"
                value={hallId}
                onChange={(e) => setHallId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {halls.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="blockDate"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Date
              </label>
              <input
                id="blockDate"
                type="date"
                required
                min={getTodayInputDate()}
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="blockStart"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Start Time
                </label>
                <input
                  id="blockStart"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="blockEnd"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  End Time
                </label>
                <input
                  id="blockEnd"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reason"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Schedule Block</span>
              )}
            </button>
          </form>

          {/* Existing Blocks */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="mb-4 text-base font-bold text-slate-900">
              Scheduled Maintenance Blocks
            </h2>

            {blocks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                No maintenance blocks scheduled.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {blocks.map((block) => (
                  <div
                    key={block.id}
                    className="flex flex-col justify-between gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {block.hallName ?? `Hall #${block.hallId}`}
                      </p>
                      <p className="mt-0.5 text-sm text-slate-600">{block.reason}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(block.blockDate)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-amber-800">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTime(block.startTime)} – {formatTime(block.endTime)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
