'use client';

import { useSyncExternalStore } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

/** How this browser can install the app: its own prompt, by hand on iPhone and iPad, or not at all. */
export type InstallMode = 'prompt' | 'ios' | null;

const DISMISSED = 'tripsplit:install-dismissed';

let promptEvent: InstallPromptEvent | null = null;
let mode: InstallMode = null;
let dismissed = false;
const listeners = new Set<() => void>();

function detect(): InstallMode {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as { standalone?: boolean }).standalone === true;
  if (standalone) return null;
  if (promptEvent) return 'prompt';
  // iPads report themselves as Macs
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
  return ios ? 'ios' : null;
}

function update() {
  mode = detect();
  listeners.forEach((l) => l());
}

// The browser fires this once, often before the page that shows the button is open
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptEvent = e as InstallPromptEvent;
    update();
  });
  window.addEventListener('appinstalled', () => {
    promptEvent = null;
    update();
  });
  mode = detect();
  try {
    dismissed = localStorage.getItem(DISMISSED) !== null;
  } catch {
    // Storage is blocked: the card comes back on the next visit
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => { listeners.delete(onChange); };
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, () => mode, () => null);
}

export function useInstallDismissed(): boolean {
  return useSyncExternalStore(subscribe, () => dismissed, () => true);
}

export function dismissInstall() {
  dismissed = true;
  try {
    localStorage.setItem(DISMISSED, '1');
  } catch {
    // Storage is blocked
  }
  listeners.forEach((l) => l());
}

export async function promptInstall() {
  const event = promptEvent;
  promptEvent = null; // the browser accepts each event only once
  await event?.prompt();
  update();
}
