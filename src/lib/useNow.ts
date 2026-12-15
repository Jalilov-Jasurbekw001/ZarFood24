import { useEffect, useState } from 'react';

/**
 * Joriy vaqt (ms). Har `intervalMs` da yangilanadi.
 * `Date.now()` render paytida emas, timer ichida chaqiriladi.
 */
export function useNow(intervalMs = 60000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
