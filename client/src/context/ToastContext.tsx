import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const styles =
            toast.type === "success"
              ? "border-[#3E6B52]/30 bg-[#FAF8F4] text-[#242522] dark:border-[#7BB694]/30 dark:bg-[#1E1F1B] dark:text-[#F3F0E9]"
              : toast.type === "error"
                ? "border-[#8C3B3B]/35 bg-[#FAF8F4] text-[#6E2626] dark:border-[#D98282]/35 dark:bg-[#1E1F1B] dark:text-[#F2C6C6]"
                : "border-[#D9D2C5] bg-[#FAF8F4] text-[#242522] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#F3F0E9]";

          const iconColor =
            toast.type === "success"
              ? "text-[#3E6B52] dark:text-[#7BB694]"
              : toast.type === "error"
                ? "text-[#8C3B3B] dark:text-[#E59898]"
                : "text-[#A18B68] dark:text-[#C5B08B]";

          const Icon =
            toast.type === "success"
              ? CheckCircle2
              : toast.type === "error"
                ? AlertCircle
                : Info;

          return (
            <motion.div
              key={toast.id}
              layout
              initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : 8, scale: reducedMotion ? 1 : 0.99 }}
              transition={{ duration: reducedMotion ? 0 : 0.18, ease: "easeOut" }}
              className={`flex items-start gap-3 rounded-lg border px-4 py-3.5 shadow-lg ${styles}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <p className="flex-1 text-sm font-normal">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="rounded-md p-0.5 opacity-60 transition-opacity hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
