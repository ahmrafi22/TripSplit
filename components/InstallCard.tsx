'use client';

import { FiShare, FiX } from 'react-icons/fi';
import { dismissInstall, promptInstall, useInstallDismissed, useInstallMode } from '@/lib/install';
import Logo from './Logo';

/** Offers to add TripSplit to the home screen, until it is installed or dismissed. */
export default function InstallCard() {
  const mode = useInstallMode();
  const dismissed = useInstallDismissed();
  if (!mode || dismissed) return null;

  return (
    <aside className="install-card" aria-label="Install TripSplit">
      <Logo className="install-card-logo" />
      <div className="install-card-text">
        <b>Add TripSplit to your home screen</b>
        {mode === 'ios' ? (
          <span>
            Tap <FiShare size={13} aria-label="Share" /> Share, then “Add to Home Screen”. It works without internet too.
          </span>
        ) : (
          <span>Opens like an app and works without internet.</span>
        )}
      </div>
      {mode === 'prompt' && (
        <button className="install-card-btn" onClick={promptInstall}>Install</button>
      )}
      <button className="install-card-close" onClick={dismissInstall} aria-label="Not now">
        <FiX size={16} />
      </button>
    </aside>
  );
}
