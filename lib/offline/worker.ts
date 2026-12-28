'use client';

/** Registers the service worker. Not during development, where it would serve old code. */
export async function registerWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    if (process.env.NODE_ENV === 'production') {
      await navigator.serviceWorker.register('/sw.js');
    } else {
      const old = await navigator.serviceWorker.getRegistrations();
      await Promise.all(old.map((r) => r.unregister()));
    }
  } catch {
    // Private windows may not allow it: the app then just needs a connection
  }
}

/** Has the worker save this version of the app for offline use. Needs a login. */
export async function prepareOffline() {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
  const { active } = await navigator.serviceWorker.ready;
  active?.postMessage({ type: 'prepare', version: process.env.NEXT_PUBLIC_APP_VERSION });
}
