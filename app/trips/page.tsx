'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { TripRow } from '@/lib/types';
import { FiPlus, FiLogIn, FiLogOut, FiCopy, FiCheck, FiLoader, FiTrash2, FiArrowRight } from 'react-icons/fi';
import { initials } from '@/lib/helpers';
import { logout } from '@/lib/account';
import { forgetTrip, getState, saveTripList, useOffline } from '@/lib/offline/store';
import { api, onReconnect } from '@/lib/offline/sync';
import { cleanUpTrips, saveForOffline, useEndedTrips } from '@/lib/offline/trips';
import { useAccount } from '@/lib/offline/useAccount';
import Logo from '@/components/Logo';
import InstallCard from '@/components/InstallCard';
import RandomLetterSwap from '@/components/RandomLetterSwap';
import SyncBar from '@/components/SyncBar';

export default function TripsPage() {
  const router = useRouter();
  const { user, checkLogin } = useAccount();
  const ready = useOffline((s) => s.ready);
  const savedTrips = useOffline((s) => s.trips);
  const trips = savedTrips ?? [];
  const endedTrips = useEndedTrips();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [newName, setNewName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchTrips = useCallback(async () => {
    try {
      const { ok, status, data } = await api<{ trips: TripRow[] }>('/api/trips');
      if (status === 401) return await checkLogin();
      if (!ok) throw new Error();
      setLoadError('');
      await saveTripList(data.trips ?? []);
      await cleanUpTrips(data.trips ?? []);
      await saveForOffline(data.trips ?? []);
    } catch {
      // Offline with a saved list: the status bar already says it may be out of date
      if (getState().offline && getState().trips) return;
      setLoadError(getState().offline
        ? 'You’re offline. Connect once to load your trips; after that they work offline too.'
        : 'Could not load your trips. Please refresh to try again.');
    }
  }, [checkLogin]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(fetchTrips);
    const stop = onReconnect(fetchTrips);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [ready, fetchTrips]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError('');
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create trip');
        setCreating(false);
        return;
      }
      setCreatedCode(data.trip.code);
      await saveTripList([data.trip, ...(getState().trips ?? [])]);
      setNewName('');
      setShowCreate(false);
      setCreating(false);
    } catch {
      setError('Could not reach the server. Creating a trip needs internet.');
      setCreating(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoining(true);
    setError('');
    try {
      const res = await fetch('/api/trips/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: joinCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to join trip');
        return;
      }
      setJoinCode('');
      setShowJoin(false);
      await fetchTrips();
    } catch {
      setError('Could not reach the server. Joining a trip needs internet.');
    } finally {
      setJoining(false);
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy. Select the code and copy it manually.');
    }
  }

  async function handleLogout() {
    if (await logout()) router.push('/join');
  }

  async function handleDelete(tripId: string, tripName: string) {
    if (!confirm(`Delete "${tripName}" and all its expenses? This cannot be undone.`)) return;
    setDeleting(tripId);
    setError('');
    try {
      const res = await fetch(`/api/trips/${tripId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      await forgetTrip(tripId);
    } catch {
      setError(`Could not delete "${tripName}". Please try again.`);
    } finally {
      setDeleting(null);
    }
  }

  if (!ready || (!savedTrips && !loadError)) {
    return (
      <div className="trips-frame">
        <div className="app">
          <div className="auth-loading"><RandomLetterSwap label="Loading..." fontSize={28} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="trips-frame">
      <div className="app">
        <div className="topbar">
          <div className="brand">
            <Logo className="brand-mark" />
            <div className="brand-name">TripSplit</div>
          </div>
          <div className="topbar-right">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="You" className="topbar-avatar-img" />
            ) : user?.name ? (
              <div className="topbar-avatar">{initials(user.name)}</div>
            ) : null}
            <button className="icon-btn" onClick={handleLogout} aria-label="Log out" title="Log out">
              <FiLogOut size={16} />
            </button>
          </div>
        </div>

        <SyncBar />

        <div className="scroll">
          <div className="trips-header">
            <h1 className="trips-title">Your Trips</h1>
            <p className="trips-sub">{trips.length} trip{trips.length !== 1 ? 's' : ''}</p>
          </div>

          {(error || loadError) && <p className="trips-error" role="alert">{error || loadError}</p>}

          {createdCode && (
            <div className="code-reveal">
              <div className="code-reveal-label">Trip created! Share this code:</div>
              <div className="code-reveal-value">{createdCode}</div>
              <button className="code-copy-btn" onClick={() => copyCode(createdCode)}>
                {copied ? <><FiCheck size={16} /> Copied</> : <><FiCopy size={16} /> Copy</>}
              </button>
            </div>
          )}

          <div className="trips-actions">
            <button className="trips-action-btn" onClick={() => { setShowCreate(true); setShowJoin(false); setError(''); }}>
              <FiPlus size={18} />
              Create Trip
            </button>
            <button className="trips-action-btn secondary" onClick={() => { setShowJoin(true); setShowCreate(false); setError(''); }}>
              <FiLogIn size={18} />
              Join Trip
            </button>
          </div>

          {showCreate && (
            <form className="trips-form" onSubmit={handleCreate}>
              <input
                type="text"
                placeholder="Trip name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
              />
              <button type="submit" disabled={creating || !newName.trim()}>
                {creating ? <FiLoader size={16} className="spin" /> : 'Create'}
              </button>
            </form>
          )}

          {showJoin && (
            <form className="trips-form" onSubmit={handleJoin}>
              <input
                type="text"
                placeholder="Enter 4‑letter code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={4}
                autoFocus
              />
              <button type="submit" disabled={joining || joinCode.length !== 4}>
                {joining ? <FiLoader size={16} className="spin" /> : 'Join'}
              </button>
            </form>
          )}

          <div className="trips-list">
            {endedTrips.map((ended) => (
              <div key={ended.id} className="trip-card">
                <button className="trip-card-main" onClick={() => router.push(`/trips/${ended.id}`)}>
                  <div className="trip-card-body">
                    <div className="trip-card-name">{ended.name}</div>
                    <div className="trip-card-meta trip-card-meta--ended">
                      No longer available &middot; {ended.unsent} unsent change{ended.unsent !== 1 ? 's' : ''}
                    </div>
                  </div>
                  <FiArrowRight className="trip-card-arrow" size={16} />
                </button>
              </div>
            ))}
            {trips.length === 0 && endedTrips.length === 0 && !loadError ? (
              <div className="trips-empty">
                <Logo className="trips-empty-icon" />
                <div className="trips-empty-title">No trips yet</div>
                <div className="trips-empty-sub">Create a trip or join one with a code.</div>
              </div>
            ) : (
              trips.map((trip) => (
                <div key={trip.id} className="trip-card">
                  <button
                    className="trip-card-main"
                    onClick={() => router.push(`/trips/${trip.id}`)}
                  >
                    <div className="trip-card-body">
                      <div className="trip-card-name">{trip.name}</div>
                      <div className="trip-card-meta">
                        <span className="trip-card-code">{trip.code}</span>
                        <span className="trip-card-sep">&middot;</span>
                        <span>{trip.member_count} member{trip.member_count !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                    <FiArrowRight className="trip-card-arrow" size={16} />
                  </button>
                  {trip.created_by === user?.id && (
                    <button
                      className="trip-card-delete"
                      onClick={(e) => { e.stopPropagation(); handleDelete(trip.id, trip.name); }}
                      disabled={deleting === trip.id}
                      title="Delete trip"
                      aria-label={`Delete ${trip.name}`}
                    >
                      {deleting === trip.id ? (
                        <FiLoader size={14} className="spin" />
                      ) : (
                        <FiTrash2 size={14} />
                      )}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <InstallCard />
        </div>
      </div>
    </div>
  );
}
