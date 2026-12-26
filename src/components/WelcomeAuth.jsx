import React, { useState } from 'react';
import {
  Activity,
  Bot,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  User,
  UserPlus,
} from 'lucide-react';

export default function WelcomeAuth({ backendStatus, onLogin, onRegister, onContinueGuest }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const checking = backendStatus?.dbMode === 'checking';
  const online = Boolean(backendStatus?.reachable);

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
    } catch (err) {
      setError(
        err.message ||
          'Unable to sign in right now. If the server was idle, wait a few seconds and try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="welcome-auth-shell">
      <div className="welcome-auth-frame">
        {/* Left Brand Panel */}
        <section className="welcome-brand-panel" aria-label="About SNAPIT">
          <div className="welcome-brand-logo">
            <div className="brand-mark">
              <Camera size={21} strokeWidth={2.5} />
            </div>
            <span>
              snap<span className="welcome-brand-it">it</span>
              <small>SMART NUTRITION</small>
            </span>
          </div>

          <div className="welcome-brand-copy">
            <span className="welcome-pill">
              <CheckCircle2 size={13} /> Personal Nutrition Companion
            </span>
            <h1>
              Snap it. Track it.
              <br />
              Eat smarter.
            </h1>
            <p>
              Log meals from a clean fresh journal, scan food photos with AI, and get meal
              combinations matched to your body weight and daily calorie goals.
            </p>
          </div>

          <ul className="welcome-features">
            <li>
              <div className="wf-icon">
                <Camera size={16} />
              </div>
              <div>
                <strong>AI Food Scanner</strong>
                <span>Upload or describe any meal for instant macro estimates</span>
              </div>
            </li>
            <li>
              <div className="wf-icon">
                <Bot size={16} />
              </div>
              <div>
                <strong>AI Nutrition Coach</strong>
                <span>Food combinations tuned to your weight &amp; calorie ratio</span>
              </div>
            </li>
            <li>
              <div className="wf-icon">
                <Activity size={16} />
              </div>
              <div>
                <strong>Live Progress Tracking</strong>
                <span>Calorie rings, macro balance, and 7-day trends synced to your account</span>
              </div>
            </li>
          </ul>

          <div className="welcome-brand-foot">
            © 2026 SNAPIT · Your meals stay private to your account
          </div>
        </section>

        {/* Right Sign-In / Register Card */}
        <section className="welcome-form-panel">
          <div className="welcome-form-card">
            <div className="welcome-form-head">
              <span className="card-kicker">
                {mode === 'login' ? 'WELCOME BACK' : 'GET STARTED FREE'}
              </span>
              <h2>{mode === 'login' ? 'Sign in to SNAPIT' : 'Create your account'}</h2>
              <p>
                {mode === 'login'
                  ? 'Access your personal food journal, goals, and AI coach history.'
                  : 'Start with a clean meal journal synced safely to MongoDB Atlas.'}
              </p>
            </div>

            <div className="auth-tabs welcome-auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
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
                role="tab"
                aria-selected={mode === 'register'}
                className={mode === 'register' ? 'selected' : ''}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                Create account
              </button>
            </div>

            <form onSubmit={submit} className="welcome-form">
              {mode === 'register' && (
                <label>
                  Full name
                  <div className="input-with-icon">
                    <User size={16} />
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      autoComplete="name"
                      required
                      minLength={2}
                    />
                  </div>
                </label>
              )}

              <label>
                Email address
                <div className="input-with-icon">
                  <Mail size={16} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                </div>
              </label>

              <label>
                Password
                <div className="input-with-icon">
                  <Lock size={16} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>

              {error && <div className="inline-alert error">{error}</div>}

              <button type="submit" className="primary-btn welcome-submit-btn" disabled={busy}>
                {busy ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                  </>
                ) : mode === 'login' ? (
                  <>
                    <LogIn size={16} /> Sign in
                  </>
                ) : (
                  <>
                    <UserPlus size={16} /> Create account
                  </>
                )}
              </button>
            </form>

            <div className="welcome-divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="secondary-btn welcome-guest-btn"
              onClick={onContinueGuest}
            >
              Continue as guest (starts empty)
            </button>

            <div className="welcome-status-line">
              <i className={online ? 'online-dot' : checking ? 'checking-dot' : 'local-dot'} />
              <span>
                {online
                  ? backendStatus.dbMode === 'mongodb'
                    ? 'Cloud sync ready · MongoDB Atlas connected'
                    : 'API online · Dev store ready'
                  : checking
                  ? 'Connecting to SNAPIT server...'
                  : 'Server waking up (may take ~30s on free tier) or use guest mode'}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
