'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { TripRow, TripType } from '@/lib/types';
import { FiPlus, FiLogIn, FiLogOut, FiCopy, FiCheck, FiLoader, FiTrash2, FiChevronRight, FiMinus } from 'react-icons/fi';
import { ask } from '@/lib/dialog';
import { going, useEntrance } from '@/lib/entrance';
import { avatarColor } from '@/lib/helpers';
import { typeOf } from '@/lib/tripTypes';
import { useCopy } from '@/lib/useCopy';
import { logout } from '@/lib/account';
import { forgetTrip, getState, saveTripList, useOffline } from '@/lib/offline/store';
import { api, onReconnect } from '@/lib/offline/sync';
import { cleanUpTrips, saveForOffline, useEndedTrips } from '@/lib/offline/trips';
import { useAccount } from '@/lib/offline/useAccount';
import Logo from '@/components/Logo';
import InstallCard from '@/components/InstallCard';
import RandomLetterSwap from '@/components/RandomLetterSwap';
import SwipeRow from '@/components/SwipeRow';
import SyncBar from '@/components/SyncBar';
import { titleIsGone } from '@/components/TabPages';
import TopBar from '@/components/TopBar';
import TripBadge from '@/components/TripBadge';
import TripTypePicker from '@/components/TripTypePicker';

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
  const [newType, setNewType] = useState<TripType | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const { copied, copy } = useCopy();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const entrance = useEntrance();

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
        body: JSON.stringify({ name: newName.trim(), type: newType }),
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
      setNewType(null);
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
    if (!(await copy(code))) setError('Could not copy. Select the code and copy it manually.');
  }

  function openTrip(id: string) {
    going('push');
    router.push(`/trips/${id}`);
  }

  async function handleLogout() {
    if (await logout()) router.push('/join');
  }

  async function handleDelete(tripId: string, tripName: string) {
    const sure = await ask({
      title: `Delete “${tripName}”?`,
      text: 'The trip and all its expenses are removed for everyone. This can’t be undone.',
      confirm: 'Delete',
    });
    if (!sure) return;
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
          <div className="auth-loading"><RandomLetterSwap label="Loading..." /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="trips-frame">
      <meta name="theme-color" content="#0F3330" />
      <div className="app" data-enter={entrance}>
        <TopBar
          avatarUrl={user?.avatar_url}
          userName={user?.name}
          color={user ? avatarColor(user.id) : undefined}
          title="Your Trips"
          titleVisible={scrolled}
        >
          <button className="icon-btn" onClick={handleLogout} aria-label="Log out" title="Log out">
            <FiLogOut size={16} />
          </button>
        </TopBar>

        <SyncBar />

        <div className="scroll" onScroll={(e) => setScrolled(titleIsGone(e))}>
          <div className="trips-header">
            <div>
              <h1 className="trips-title">Your Trips</h1>
              <p className="trips-sub">{trips.length} trip{trips.length !== 1 ? 's' : ''}</p>
            </div>
            {trips.some((t) => t.created_by === user?.id) && (
              <button className="text-btn" onClick={() => setEditing((e) => !e)}>{editing ? 'Done' : 'Edit'}</button>
            )}
          </div>

          {(error || loadError) && <p className="trips-error" role="alert">{error || loadError}</p>}

          {createdCode && (
            <div className="code-reveal">
              <div className="code-reveal-label">Trip created! Share this code:</div>
              <div className="code-reveal-value">{createdCode}</div>
              <button className="btn btn--small" onClick={() => copyCode(createdCode)}>
                {copied ? <><FiCheck size={16} /> Copied</> : <><FiCopy size={16} /> Copy</>}
              </button>
            </div>
          )}

          <div className="trips-actions">
            <button className="btn" onClick={() => { setShowCreate(true); setShowJoin(false); setError(''); }}>
              <FiPlus size={18} />
              Create Trip
            </button>
            <button className="btn btn--quiet" onClick={() => { setShowJoin(true); setShowCreate(false); setError(''); }}>
              <FiLogIn size={18} />
              Join Trip
            </button>
          </div>

          {showCreate && (
            <form className="trips-form trips-form--create" onSubmit={handleCreate}>
              <input
                type="text"
                placeholder="Trip name"
                aria-label="Trip name"
                enterKeyHint="go"
                autoComplete="off"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
              />
              <TripTypePicker selected={newType} onSelect={setNewType} />
              <button type="submit" className="btn btn--wide" disabled={creating || !newName.trim()}>
                {creating ? <FiLoader size={16} className="spin" /> : 'Create'}
              </button>
            </form>
          )}

          {showJoin && (
            <form className="trips-form" onSubmit={handleJoin}>
              <input
                type="text"
                placeholder="Enter 4‑letter code"
                aria-label="Trip code"
                enterKeyHint="go"
                autoComplete="off"
                autoCapitalize="characters"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={4}
                autoFocus
              />
              <button type="submit" className="btn" disabled={joining || joinCode.length !== 4}>
                {joining ? <FiLoader size={16} className="spin" /> : 'Join'}
              </button>
            </form>
          )}

          <div className="trips-list">
            {endedTrips.map((ended) => (
              <div key={ended.id} className="trip-card">
                <button className="trip-card-main" onClick={() => openTrip(ended.id)}>
                  <TripBadge type={null} />
                  <div className="trip-card-body">
                    <div className="trip-card-name">{ended.name}</div>
                    <div className="trip-card-meta trip-card-meta--ended">
                      No longer available &middot; {ended.unsent} unsent change{ended.unsent !== 1 ? 's' : ''}
                    </div>
                  </div>
                  <FiChevronRight className="trip-card-arrow" size={18} />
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
              trips.map((trip) => {
                const row = (
                  <button className="trip-card-main" onClick={() => openTrip(trip.id)}>
                    <TripBadge type={typeOf(trip)} />
                    <div className="trip-card-body">
                      <div className="trip-card-name">{trip.name}</div>
                      <div className="trip-card-meta">
                        <span className="trip-card-code">{trip.code}</span>
                        <span className="meta-sep" />
                        <span>{trip.member_count} member{trip.member_count !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                    {deleting === trip.id
                      ? <FiLoader className="trip-card-arrow spin" size={18} />
                      : <FiChevronRight className="trip-card-arrow" size={18} />}
                  </button>
                );
                // Only whoever made a trip can delete it
                if (trip.created_by !== user?.id) return <div key={trip.id} className="trip-card">{row}</div>;

                const remove = () => handleDelete(trip.id, trip.name);
                return (
                  <div key={trip.id} className="trip-card">
                    <button
                      className="trip-card-minus"
                      data-visible={editing || undefined}
                      onClick={remove}
                      disabled={!editing || deleting === trip.id}
                      aria-label={`Delete ${trip.name}`}
                    >
                      <span><FiMinus size={14} strokeWidth={4} /></span>
                    </button>
                    <SwipeRow
                      actions={(
                        <button className="swipe-btn swipe-btn--delete" onClick={remove} aria-label={`Delete ${trip.name}`}>
                          <FiTrash2 size={18} />
                        </button>
                      )}
                    >
                      {row}
                    </SwipeRow>
                  </div>
                );
              })
            )}
          </div>

          <InstallCard />
        </div>
      </div>
    </div>
  );
}
