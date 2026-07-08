'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/backend/lib/supabase/client';
import { TripRow } from '@/lib/types';
import { PiSquareSplitHorizontalFill } from 'react-icons/pi';
import { FiPlus, FiLogIn, FiCopy, FiCheck, FiLoader, FiTrash2 } from 'react-icons/fi';
import { initials } from '@/lib/helpers';
import RandomLetterSwap from '@/components/RandomLetterSwap';

export default function TripsPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; email: string; name: string; avatar_url: string | null } | null>(null);
  const [trips, setTrips] = useState<TripRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [newName, setNewName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace('/join');
        return;
      }
      setUser({
        id: data.user.id,
        email: data.user.email ?? '',
        name: data.user.user_metadata?.name ?? '',
        avatar_url: data.user.user_metadata?.avatar_url ?? null,
      });
      fetchTrips();
    });
  }, [router]);

  async function fetchTrips() {
    try {
      const res = await fetch('/api/trips');
      if (res.ok) {
        const data = await res.json();
        setTrips(data.trips || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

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
      setTrips((prev) => [data.trip, ...prev]);
      setNewName('');
      setCreating(false);
    } catch {
      setError('Network error');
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
        setJoining(false);
        return;
      }
      setJoinCode('');
      setShowJoin(false);
      fetchTrips();
    } catch {
      setError('Network error');
      setJoining(false);
    }
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleDelete(tripId: string, tripName: string) {
    if (!confirm(`Delete "${tripName}" and all its expenses? This cannot be undone.`)) return;
    setDeleting(tripId);
    try {
      const res = await fetch(`/api/trips/${tripId}`, { method: 'DELETE' });
      if (res.ok) {
        setTrips((prev) => prev.filter((t) => t.id !== tripId));
      }
    } catch {
      // ignore
    } finally {
      setDeleting(null);
    }
  }

  if (loading) {
    return (
      <div className="frame">
        <div className="app">
          <div className="auth-loading"><RandomLetterSwap label="Loading..." fontSize={28} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="frame">
      <div className="app">
        <div className="topbar">
          <div className="brand">
            <div className="brand-mark">
              <PiSquareSplitHorizontalFill size={17} color="#fff" />
            </div>
            <div className="brand-name">TripSplit</div>
          </div>
          <div className="topbar-right">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="You" className="topbar-avatar-img" />
            ) : user?.name ? (
              <div className="topbar-avatar">{initials(user.name)}</div>
            ) : null}
          </div>
        </div>

        <div className="scroll">
          <div className="trips-header">
            <h1 className="trips-title">Your Trips</h1>
            <p className="trips-sub">{trips.length} trip{trips.length !== 1 ? 's' : ''}</p>
          </div>

          {error && <div className="error-msg" style={{ margin: '0 16px 12px' }}>{error}</div>}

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
            {trips.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <PiSquareSplitHorizontalFill size={36} />
                </div>
                <div className="empty-title">No trips yet</div>
                <div className="empty-sub">Create a trip or join one with a code.</div>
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
                        <span>{trip.member_count} member{trip.member_count !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                  </button>
                  <div className="trip-card-actions">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="trip-card-arrow">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                    {trip.created_by === user?.id && (
                      <button
                        className="trip-card-delete"
                        onClick={(e) => { e.stopPropagation(); handleDelete(trip.id, trip.name); }}
                        disabled={deleting === trip.id}
                        title="Delete trip"
                      >
                        {deleting === trip.id ? (
                          <FiLoader size={14} className="spin" />
                        ) : (
                          <FiTrash2 size={14} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
