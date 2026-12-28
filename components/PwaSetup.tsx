'use client';

import { useEffect } from 'react';
// Loaded on every page so the browser's install event is never missed
import '@/lib/install';
import { registerWorker } from '@/lib/offline/worker';

export default function PwaSetup() {
  useEffect(() => {
    // After the page itself, so the first visit does not get slower
    if (document.readyState === 'complete') {
      void registerWorker();
      return;
    }
    window.addEventListener('load', registerWorker, { once: true });
    return () => window.removeEventListener('load', registerWorker);
  }, []);

  return null;
}
