"use client";

import { useEffect, useRef, useState } from "react";

interface AnimatedNumberProps {
  value: number;
  durationMs?: number;
  decimals?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  durationMs = 460,
  decimals = 0,
  className,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState<number>(value);
  const fromRef = useRef<number>(value);

  useEffect(() => {
    const startVal = fromRef.current;
    const delta = value - startVal;
    if (Math.abs(delta) < 0.01) {
      fromRef.current = value;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth easeOutExpo curve
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const next = startVal + delta * eased;
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      fromRef.current = value;
    };
  }, [value, durationMs]);

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : String(Math.round(display));

  return <span className={className}>{formatted}</span>;
}
