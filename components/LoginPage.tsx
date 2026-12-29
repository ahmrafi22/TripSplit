'use client';

import { useState } from 'react';
import { createClient } from '@/backend/lib/supabase/client';
import { FiArrowLeft, FiEye, FiEyeOff, FiLoader } from 'react-icons/fi';
import Logo from './Logo';

type Mode = 'login' | 'signup';

export default function LoginPage({
  onBack,
  onAuthed,
  initialMode = 'login',
}: {
  onBack: () => void;
  onAuthed: () => void;
  initialMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
    const body =
      mode === 'signup'
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong.');
        setLoading(false);
        return;
      }

      // Email confirmation is on: there is no session yet, so /trips would bounce back here
      if (data.needsConfirmation) {
        setMode('login');
        setPassword('');
        setNotice('Check your email to confirm your account, then log in.');
        setLoading(false);
        return;
      }

      await supabase.auth.getSession();
      onAuthed();
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="lp-login-page">
      <div className="lp-login-bg" />

      <button className="icon-btn lp-login-back" onClick={onBack} aria-label="Back">
        <FiArrowLeft size={18} />
      </button>

      <div className="lp-login-card">
        <div className="lp-login-brand">
          <Logo className="lp-login-mark" />
          <span className="lp-login-brand-name">TripSplit</span>
        </div>

        <div className="lp-login-tabs" data-mode={mode}>
          <button
            className={`lp-login-tab ${mode === 'login' ? 'active' : ''}`}
            aria-pressed={mode === 'login'}
            onClick={() => { setMode('login'); setError(''); setNotice(''); }}
          >
            Log In
          </button>
          <button
            className={`lp-login-tab ${mode === 'signup' ? 'active' : ''}`}
            aria-pressed={mode === 'signup'}
            onClick={() => { setMode('signup'); setError(''); setNotice(''); }}
          >
            Sign Up
          </button>
        </div>

        <form className="lp-login-form" onSubmit={handleSubmit}>
          <div className="lp-group">
            {mode === 'signup' && (
              <div className="lp-field">
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            )}
            <div className="lp-field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="text"
                inputMode="email"
                autoCapitalize="none"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="lp-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                autoCapitalize="none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
          </div>

          {error && <p className="lp-login-error" role="alert">{error}</p>}
          {notice && <p className="lp-login-notice" role="status">{notice}</p>}

          <button type="submit" className="btn btn--wide" disabled={loading}>
            {loading
              ? <><FiLoader size={17} className="spin" /> Please wait…</>
              : mode === 'login'
                ? 'Log In'
                : 'Create Account'}
          </button>
        </form>

        <p className="lp-login-switch">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            className="lp-login-switch-link"
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setNotice(''); }}
          >
            {mode === 'login' ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
    </div>
  );
}
