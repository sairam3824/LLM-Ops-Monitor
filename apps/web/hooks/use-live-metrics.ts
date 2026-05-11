'use client';

import { useEffect, useRef } from 'react';

export function useLiveMetrics(onUpdate: () => void) {
  const callbackRef = useRef(onUpdate);
  callbackRef.current = onUpdate;

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_LIVE_UPDATES !== 'true') {
      return;
    }

    const source = new EventSource('/api/live');
    const handler = () => callbackRef.current();
    source.addEventListener('update', handler);

    return () => {
      source.removeEventListener('update', handler);
      source.close();
    };
  }, []);
}
