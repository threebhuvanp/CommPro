import { useEffect, useRef, useState, type ReactNode } from "react";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

export function useHeroScrollProgress(): number {
  const reducedMotion = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    const update = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const vh = Math.max(window.innerHeight, 560);
        const ratio = Math.min(Math.max(window.scrollY / vh, 0), 1);
        setProgress(ratio);
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", update);
    };
  }, [reducedMotion]);

  return reducedMotion ? 0 : progress;
}

export function Reveal({
  children,
  className = "",
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    if (reducedMotion) return;

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const isVisible = reducedMotion || visible;

  return (
    <div
      ref={ref}
      style={
        reducedMotion
          ? undefined
          : {
              transitionDelay: `${delayMs}ms`,
            }
      }
      className={
        reducedMotion
          ? className
          : `transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isVisible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
            } ${className}`
      }
    >
      {children}
    </div>
  );
}

export function ImageReveal({
  children,
  className = "",
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    if (reducedMotion) return;

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const isVisible = reducedMotion || visible;

  return (
    <div
      ref={ref}
      style={
        reducedMotion
          ? undefined
          : {
              transitionDelay: `${delayMs}ms`,
              clipPath: isVisible ? "inset(0% 0% 0% 0%)" : "inset(6% 0% 0% 0%)",
            }
      }
      className={`overflow-hidden ${
        reducedMotion
          ? ""
          : `transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isVisible ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
            }`
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function EntranceReveal({
  children,
  className = "",
  delayMs = 0,
  yOffset = 18,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  yOffset?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const isShown = reducedMotion || mounted;

  return (
    <div
      style={
        reducedMotion
          ? undefined
          : {
              transitionDelay: `${delayMs}ms`,
              transform: isShown ? "translate3d(0, 0, 0)" : `translate3d(0, ${yOffset}px, 0)`,
            }
      }
      className={
        reducedMotion
          ? className
          : `transition-all duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isShown ? "opacity-100" : "opacity-0"
            } ${className}`
      }
    >
      {children}
    </div>
  );
}

export function ParallaxHero({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const progress = useHeroScrollProgress();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const scale = 1 + progress * 0.08;
  const translateY = progress * 64;

  return (
    <div
      style={
        reducedMotion
          ? undefined
          : {
              transform: `translate3d(0, ${translateY}px, 0) scale(${mounted ? scale : 1.07})`,
              opacity: mounted ? 1 : 0,
            }
      }
      className={`will-change-transform transition-[opacity,transform] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      {children}
    </div>
  );
}

export function PageTransition({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  // Page entrances are owned by the router transition in AppLayout or by the
  // page's own motion sequence (for example, the GSAP landing hero).
  return <div className={className}>{children}</div>;
}

export function AnimatedCounter({
  value,
  durationMs = 700,
}: {
  value: number;
  durationMs?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(value);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const from = 0;
    const to = value;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / durationMs, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, reducedMotion]);

  return <span>{(reducedMotion ? value : displayValue).toLocaleString()}</span>;
}
