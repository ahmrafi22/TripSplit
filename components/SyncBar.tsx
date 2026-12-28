'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiAlertCircle, FiCheck, FiRefreshCw, FiWifiOff, FiX } from 'react-icons/fi';
import { relTime } from '@/lib/helpers';
import { clearNotices, useOffline } from '@/lib/offline/store';

const count = (n: number) => `${n} change${n === 1 ? '' : 's'}`;

/** Says what is not synced and why. Takes no space while everything is up to date. */
export default function SyncBar({ savedAt }: { savedAt?: number }) {
  const ready = useOffline((s) => s.ready);
  const offline = useOffline((s) => s.offline);
  const behind = useOffline((s) => s.behind);
  const needsLogin = useOffline((s) => s.needsLogin);
  const changes = useOffline((s) => s.changes);
  const notices = useOffline((s) => s.notices);

  const refused = changes.filter((c) => c.error).length;
  const waiting = changes.length - refused;
  const catchingUp = behind && waiting > 0;

  // Say so briefly once changes that had to wait are through
  const [wasCatchingUp, setWasCatchingUp] = useState(false);
  const [done, setDone] = useState(false);
  if (catchingUp !== wasCatchingUp) {
    setWasCatchingUp(catchingUp);
    setDone(!catchingUp && refused === 0);
  }
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 4000);
    return () => clearTimeout(timer);
  }, [done]);

  if (!ready) return null;

  let status = null;
  if (needsLogin && waiting > 0) {
    status = <><FiAlertCircle /><span>{count(waiting)} not synced. <Link href="/join">Log in again</Link> to send {waiting === 1 ? 'it' : 'them'}.</span></>;
  } else if (offline && waiting > 0) {
    status = <><FiWifiOff /><span>You’re offline. {count(waiting)} will sync when you’re back online.</span></>;
  } else if (offline) {
    status = <><FiWifiOff /><span>You’re offline.{savedAt ? ` Last updated ${relTime(savedAt).toLowerCase()}.` : ''}</span></>;
  } else if (catchingUp) {
    status = <><FiRefreshCw className="spin" /><span>Syncing {count(waiting)}…</span></>;
  } else if (done) {
    status = <><FiCheck /><span>Everything is synced.</span></>;
  }

  return (
    <div className="sync-bar" role="status">
      {status && <div className="sync-row">{status}</div>}
      {refused > 0 && (
        <div className="sync-row sync-row--problem">
          <FiAlertCircle />
          <span>{count(refused)} couldn’t sync. Open the marked expense to see why.</span>
        </div>
      )}
      {notices.length > 0 && (
        <div className="sync-row sync-row--problem">
          <FiAlertCircle />
          <span>{notices.map((text, i) => <span key={i} className="sync-notice">{text}</span>)}</span>
          <button onClick={clearNotices} aria-label="Dismiss"><FiX size={15} /></button>
        </div>
      )}
    </div>
  );
}
