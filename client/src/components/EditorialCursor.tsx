import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "./MotionPrimitives";

export function EditorialCursor() {
  const reducedMotion = usePrefersReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined" || !window.matchMedia) {
      setEnabled(false);
      return;
    }

    const finePointer = window.matchMedia("(pointer: fine) and (hover: hover)");
    const updateEnabled = () => setEnabled(finePointer.matches);
    updateEnabled();
    finePointer.addEventListener("change", updateEnabled);
    return () => finePointer.removeEventListener("change", updateEnabled);
  }, [reducedMotion]);

  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;
    const handleMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const cursorEl = target?.closest<HTMLElement>("[data-cursor]");
      const interactiveEl = target?.closest<HTMLElement>(
        "a, button, input, select, textarea, [role='button']",
      );

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setPos({ x: e.clientX, y: e.clientY });
        setVisible(true);
        setLabel(cursorEl?.dataset.cursor ?? null);
        setInteractive(Boolean(interactiveEl));
      });
    };

    const handleLeave = () => setVisible(false);

    window.addEventListener("mousemove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
    };
  }, [enabled]);

  if (!enabled || !visible) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`,
      }}
      className="pointer-events-none fixed left-0 top-0 z-50 hidden transition-transform duration-75 ease-out lg:block"
    >
      {label ? (
        <div className="flex items-center justify-center rounded-full border border-[#A18B68]/60 bg-[#242522]/90 px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#F3F0E9] shadow-lg backdrop-blur-xs dark:border-[#C5B08B]/60 dark:bg-[#F3F0E9]/95 dark:text-[#151613]">
          {label}
        </div>
      ) : (
        <div
          className={`rounded-full border transition-all duration-200 ${
            interactive
              ? "h-8 w-8 border-[#A18B68]/70 bg-[#A18B68]/10 dark:border-[#C5B08B]/70 dark:bg-[#C5B08B]/10"
              : "h-3.5 w-3.5 border-[#A18B68]/60 bg-transparent dark:border-[#C5B08B]/60"
          }`}
        />
      )}
    </div>
  );
}
