import { useEffect, useRef } from 'react';

const EVENTS: (keyof WindowEventMap)[] = [
  'mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel',
];

interface Options {
  onTimeout: () => void;
  onWarn?: () => void;
  onCancelWarn?: () => void;
  enabled: boolean;
  timeoutMs?: number;
  warningMs?: number;
}

export function useInactivityLogout({
  onTimeout,
  onWarn,
  onCancelWarn,
  enabled,
  timeoutMs = 60_000,
  warningMs = 15_000,
}: Options) {
  const warnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warnActive = useRef(false);
  const cb = useRef({ onTimeout, onWarn, onCancelWarn });

  useEffect(() => {
    cb.current = { onTimeout, onWarn, onCancelWarn };
  }, [onTimeout, onWarn, onCancelWarn]);

  useEffect(() => {
    if (!enabled) return;

    const clearAll = () => {
      if (warnTimer.current) clearTimeout(warnTimer.current);
      if (logoutTimer.current) clearTimeout(logoutTimer.current);
    };

    const reset = () => {
      clearAll();
      if (warnActive.current) {
        warnActive.current = false;
        cb.current.onCancelWarn?.();
      }
      warnTimer.current = setTimeout(() => {
        warnActive.current = true;
        cb.current.onWarn?.();
      }, Math.max(0, timeoutMs - warningMs));
      logoutTimer.current = setTimeout(() => {
        warnActive.current = false;
        cb.current.onTimeout();
      }, timeoutMs);
    };

    reset();
    EVENTS.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));

    return () => {
      clearAll();
      EVENTS.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [enabled, timeoutMs, warningMs]);
}
