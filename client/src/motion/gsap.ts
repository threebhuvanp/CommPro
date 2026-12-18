import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { DependencyList, RefObject } from "react";

// Keep plugin registration in one module so bundlers retain ScrollTrigger and
// every feature uses the same GSAP instance.
gsap.registerPlugin(useGSAP, ScrollTrigger);

export { gsap, ScrollTrigger, useGSAP };

/**
 * Run GSAP work scoped to a React element. The GSAP media context responds to
 * live prefers-reduced-motion changes and reverts its animations, including
 * ScrollTriggers, when the preference changes or the component unmounts.
 *
 * Keep each animated property owned by either GSAP, Motion, or CSS. For GSAP
 * work started later by an event handler, use useGSAP directly and wrap the
 * handler with its contextSafe callback.
 */
export function useScopedGsap<T extends Element>(
  scopeRef: RefObject<T | null>,
  setup: (scope: T) => void | (() => void),
  dependencies: DependencyList = [],
) {
  const dependencyValues = [...dependencies];

  return useGSAP(
    () => {
      const scope = scopeRef.current;
      if (!scope) return;

      const media = gsap.matchMedia(scope);
      media.add("(prefers-reduced-motion: no-preference)", () => {
        return setup(scope);
      });

      return () => media.revert();
    },
    {
      scope: scopeRef,
      dependencies: dependencyValues,
      revertOnUpdate: dependencyValues.length > 0,
    },
  );
}
