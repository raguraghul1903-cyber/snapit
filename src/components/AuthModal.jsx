import React, { useState } from 'react';
import { Camera, Lock, LogIn, Mail, User, UserPlus, X } from 'lucide-react';

export default function AuthModal({ initialMode = 'login', backendStatus, onLogin, onRegister, onClose }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const offline = backendStatus && !backendStatus.reachable;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'register') {
        await onRegister({ name, email, password });
      } else {
        await onLogin({ email, password });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="add-modal auth-modal">
        <div className="modal-heading">
          <div className="auth-brand-row">
            <div className="brand-mark auth-mark">
              <Camera size={18} strokeWidth={2.5} />
            </div>
            <div>
              <span className="card-kicker">SNAPIT ACCOUNT</span>
              <h2>{mode === 'login' ? 'Sign in to sync' : 'Create your account'}</h2>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        <p className="modal-desc">
          {mode === 'login'
            ? 'Access your saved meals, daily goals, and AI scan history from the SNAPIT backend.'
            : 'Create an account to save your food journal and AI nutrition estimates to the database.'}
        </p>

        {offline && (
          <div className="inline-alert warning">
            Backend API is currently unreachable. Start the server with{' '}
            <code>npm --prefix backend run dev</code> or continue in local browser mode.
          </div>
        )}

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === 'login' ? 'selected' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'selected' : ''}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create account
          </button>
        </div>

        <form onSubmit={submit}>
          {mode === 'register' && (
            <label>
              Full name
              <div className="input-with-icon">
                <User size={15} />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Raghul G"
                  required
                  minLength={2}
                />
              </div>
            </label>
          )}
          <label>
            Email address
            <div className="input-with-icon">
              <Mail size={15} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
          </label>
          <label>
            Password
            <div className="input-with-icon">
              <Lock size={15} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                minLength={6}
              />
            </div>
          </label>

          {error && <div className="inline-alert error">{error}</div>}

          <div className="modal-actions auth-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Use guest mode
            </button>
            <button className="primary-btn" type="submit" disabled={busy || offline}>
              {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
