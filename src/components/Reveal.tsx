"use client";

import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";

/**
 * One signature moment: the proof sheet registers itself on first paint.
 * Elements marked data-rise lift into place, and the cut line draws last.
 * Reduced motion returns the final state immediately.
 */
export default function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-rise]"));
    if (targets.length === 0) return;

    const animation = animate(targets, {
      y: [26, 0],
      opacity: [0, 1],
      duration: 680,
      delay: stagger(90),
      ease: "outExpo",
    });

    return () => {
      animation.revert();
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
