import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useState, type PointerEvent, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";

const MotionLink = motion(Link);

function useFinePointer() {
  const [finePointer, setFinePointer] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const query = window.matchMedia("(pointer: fine) and (hover: hover)");
    const update = () => setFinePointer(query.matches && !reducedMotion);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [reducedMotion]);

  return { finePointer, reducedMotion: Boolean(reducedMotion) };
}

export function VenueTiltCard({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) {
  const { finePointer, reducedMotion } = useFinePointer();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 180, damping: 22, mass: 0.5 });
  const rotateY = useSpring(y, { stiffness: 180, damping: 22, mass: 0.5 });

  const handleMove = (event: PointerEvent<HTMLElement>) => {
    if (!finePointer || reducedMotion || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const xRatio = (event.clientX - bounds.left) / bounds.width - 0.5;
    const yRatio = (event.clientY - bounds.top) / bounds.height - 0.5;
    x.set(-yRatio * 3.5);
    y.set(xRatio * 4.5);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onPointerMove={handleMove}
      onPointerLeave={reset}
      style={{ rotateX, rotateY, transformPerspective: 1100, transformStyle: "preserve-3d" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MagneticLink({
  children,
  to,
  className,
}: Pick<LinkProps, "to"> & { children: ReactNode; className: string }) {
  const { finePointer, reducedMotion } = useFinePointer();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 240, damping: 18, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 240, damping: 18, mass: 0.35 });

  const handleMove = (event: PointerEvent<HTMLAnchorElement>) => {
    if (!finePointer || reducedMotion || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - bounds.left - bounds.width / 2) * 0.12);
    y.set((event.clientY - bounds.top - bounds.height / 2) * 0.12);
  };

  return (
    <motion.div style={{ x: springX, y: springY }} onPointerLeave={() => { x.set(0); y.set(0); }}>
      <MotionLink
        to={to}
        onPointerMove={handleMove}
        whileTap={reducedMotion ? undefined : { scale: 0.98 }}
        transition={{ type: "spring", stiffness: 400, damping: 24 }}
        className={className}
      >
        {children}
      </MotionLink>
    </motion.div>
  );
}
