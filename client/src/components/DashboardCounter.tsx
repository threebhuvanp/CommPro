import { animate, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/** Counts once on first view; subsequent API refreshes update without replaying. */
export function DashboardCounter({ value }: { value: number }) {
  const elementRef = useRef<HTMLSpanElement>(null);
  const hasCounted = useRef(false);
  const motionValue = useMotionValue(0);
  const inView = useInView(elementRef, { once: true, amount: 0.5 });
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const unsubscribe = motionValue.on("change", (next) => {
      if (elementRef.current) elementRef.current.textContent = Math.round(next).toLocaleString();
    });
    return unsubscribe;
  }, [motionValue]);

  useEffect(() => {
    if (reducedMotion) {
      hasCounted.current = true;
      motionValue.set(value);
      return;
    }
    if (!inView) return;
    if (hasCounted.current) {
      motionValue.set(value);
      return;
    }

    hasCounted.current = true;
    const controls = animate(motionValue, value, { duration: 0.65, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [inView, motionValue, reducedMotion, value]);

  return <span ref={elementRef} aria-label={value.toLocaleString()}>{reducedMotion ? value.toLocaleString() : "0"}</span>;
}
