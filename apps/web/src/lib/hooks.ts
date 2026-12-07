"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Returns a debounced copy of `value` that updates after `delayMs` of inactivity. */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(id);
  }, [value, delayMs]);

  return debounced;
}

/** Returns a throttled callback that invokes at most once per `intervalMs`. */
export function useThrottle<Args extends unknown[]>(
  fn: (...args: Args) => void,
  intervalMs = 16,
): (...args: Args) => void {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });

  const lastRunRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return useCallback(
    (...args: Args) => {
      const now = Date.now();
      const remaining = intervalMs - (now - lastRunRef.current);
      if (remaining <= 0) {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        lastRunRef.current = now;
        fnRef.current(...args);
      } else if (timerRef.current === null) {
        timerRef.current = window.setTimeout(() => {
          lastRunRef.current = Date.now();
          timerRef.current = null;
          fnRef.current(...args);
        }, remaining);
      }
    },
    [intervalMs],
  );
}
