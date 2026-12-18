import { AlertTriangle } from "lucide-react";

export function LoadingSpinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-4 py-16 text-[#6E6A61] dark:text-[#A39E93]"
    >
      <div className="h-7 w-7 animate-spin rounded-full border border-[#D9D2C5] border-t-[#A18B68] dark:border-[#2E2F29] dark:border-t-[#C5B08B]" />
      <p className="text-xs font-medium uppercase tracking-[0.2em]">{label}</p>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-[#D9D2C5]/70 bg-[#FAF8F4] p-5 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
          >
            <div className="h-3 w-24 rounded bg-[#EAE4D8] dark:bg-[#2A2B25]" />
            <div className="mt-5 h-8 w-14 rounded bg-[#EAE4D8] dark:bg-[#2A2B25]" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-xl border border-[#D9D2C5]/70 bg-[#FAF8F4] lg:col-span-2 dark:border-[#2E2F29] dark:bg-[#1E1F1B]" />
        <div className="h-72 animate-pulse rounded-xl border border-[#D9D2C5]/70 bg-[#FAF8F4] dark:border-[#2E2F29] dark:bg-[#1E1F1B]" />
      </div>
    </div>
  );
}

export function CatalogueSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-xl border border-[#D9D2C5]/70 bg-[#FAF8F4] dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
        >
          <div className="aspect-[16/10] w-full animate-pulse bg-[#EAE4D8] dark:bg-[#262722]" />
          <div className="space-y-3 p-6">
            <div className="h-3 w-24 animate-pulse rounded bg-[#EAE4D8] dark:bg-[#262722]" />
            <div className="h-7 w-2/3 animate-pulse rounded bg-[#EAE4D8] dark:bg-[#262722]" />
            <div className="h-4 w-full animate-pulse rounded bg-[#EAE4D8] dark:bg-[#262722]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-lg border border-[#8C3B3B]/25 bg-[#8C3B3B]/5 p-4 text-[#6E2626] dark:border-[#D98282]/30 dark:bg-[#D98282]/10 dark:text-[#F2C6C6] sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#8C3B3B] dark:text-[#E59898]" />
        <p className="text-sm font-normal">{message}</p>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-[#8C3B3B]/30 bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium tracking-wide text-[#6E2626] transition-colors hover:bg-[#8C3B3B]/10 dark:border-[#D98282]/30 dark:bg-[#1E1F1B] dark:text-[#F2C6C6] dark:hover:bg-[#D98282]/15"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
