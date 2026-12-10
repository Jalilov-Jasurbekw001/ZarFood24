import { useEffect, useState } from 'react';

const MOCK_DELAY = 400;

/**
 * Mock ma'lumot uchun sun'iy kechikish.
 * Real API kelganda shu joy almashtiriladi.
 */
export function useMockLoading(delay: number = MOCK_DELAY): boolean {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return loading;
}
