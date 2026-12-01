import React, { useEffect, useState, useRef } from 'react';

/**
 * AnimatedCounter (#25 KPI Counter from rak-ui-microinteractions)
 * Smooth requestAnimationFrame ease-out count-up with tabular-nums
 * and automatic prefers-reduced-motion fallback.
 */
export const AnimatedCounter = ({ value = 0, duration = 520, prefix = '', suffix = '' }) => {
  const target = Number(value) || 0;
  const [displayVal, setDisplayVal] = useState(target);
  const prevTargetRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayVal(target);
      prevTargetRef.current = target;
      return;
    }

    const startVal = prevTargetRef.current;
    const diff = target - startVal;
    if (diff === 0) {
      setDisplayVal(target);
      return;
    }

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // cubic ease-out
      setDisplayVal(Math.round(startVal + diff * eased));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayVal(target);
        prevTargetRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, duration]);

  return (
    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
      {prefix}
      {displayVal.toLocaleString('th-TH', { minimumFractionDigits: 0 })}
      {suffix}
    </span>
  );
};
