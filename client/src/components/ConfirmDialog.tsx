import { AlertTriangle, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning";
  requireTypedText?: string;
  isSubmitting?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  requireTypedText,
  isSubmitting = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const reducedMotion = useReducedMotion();
  const [typedValue, setTypedValue] = useState("");

  useEffect(() => {
    if (!open) {
      setTypedValue("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onCancel]);

  const isConfirmationSatisfied =
    !requireTypedText || typedValue.trim() === requireTypedText;

  return (
    <AnimatePresence>
      {open ? <motion.div
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <motion.div
        className="fixed inset-0 bg-[#151613]/60 backdrop-blur-xs"
        onClick={() => {
          if (!isSubmitting) onCancel();
        }}
      />

      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : 6, scale: reducedMotion ? 1 : 0.99 }}
        transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-7 shadow-2xl dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                variant === "danger"
                  ? "border-[#8C3B3B]/30 bg-[#8C3B3B]/10 text-[#8C3B3B] dark:border-[#D98282]/30 dark:bg-[#D98282]/10 dark:text-[#E59898]"
                  : "border-[#A18B68]/40 bg-[#A18B68]/10 text-[#A18B68] dark:border-[#C5B08B]/40 dark:bg-[#C5B08B]/10 dark:text-[#C5B08B]"
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2
              id="confirm-dialog-title"
              className="font-serif text-2xl font-medium tracking-tight text-[#242522] dark:text-[#F3F0E9]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-full p-1.5 text-[#6E6A61] transition-colors hover:bg-[#EAE4D8] hover:text-[#242522] disabled:opacity-50 dark:text-[#9E998E] dark:hover:bg-[#2B2C26] dark:hover:text-[#F3F0E9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#5C5850] dark:text-[#B8B2A6]">
          {description}
        </p>

        {requireTypedText ? (
          <div className="mt-5 space-y-2 rounded-lg border border-[#8C3B3B]/25 bg-[#8C3B3B]/5 p-4 dark:border-[#D98282]/30 dark:bg-[#D98282]/10">
            <label
              htmlFor="confirm-typed-phrase"
              className="block text-xs font-medium text-[#6E2626] dark:text-[#F2C6C6]"
            >
              Type{" "}
              <span className="font-mono font-semibold tracking-wide">
                {requireTypedText}
              </span>{" "}
              to confirm:
            </label>
            <input
              id="confirm-typed-phrase"
              type="text"
              autoComplete="off"
              disabled={isSubmitting}
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              placeholder={requireTypedText}
              className="w-full rounded-lg border border-[#8C3B3B]/30 bg-[#FAF8F4] px-3 py-2 font-mono text-sm text-[#242522] placeholder:text-[#9E998E] focus:border-[#8C3B3B] focus:outline-none dark:border-[#D98282]/40 dark:bg-[#151613] dark:text-[#F3F0E9]"
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-lg border border-[#D9D2C5] bg-transparent px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#242522] transition-colors hover:bg-[#EAE4D8]/60 disabled:opacity-50 dark:border-[#383932] dark:text-[#F3F0E9] dark:hover:bg-[#262722]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isSubmitting || !isConfirmationSatisfied}
            onClick={() => void onConfirm()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#8C3B3B] px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF8F4] transition-colors hover:bg-[#752F2F] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#A64B4B] dark:hover:bg-[#903D3D]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Processing</span>
              </>
            ) : (
              <span>{confirmLabel}</span>
            )}
          </button>
        </div>
      </motion.div>
      </motion.div> : null}
    </AnimatePresence>
  );
}
