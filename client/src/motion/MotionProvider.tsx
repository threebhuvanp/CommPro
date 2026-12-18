import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Apply the user's system reduced-motion preference to Motion components. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
