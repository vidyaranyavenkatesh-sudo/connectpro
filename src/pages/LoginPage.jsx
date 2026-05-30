import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginWithEmail, loginWithGoogle } from '../firebase/auth';
import { checkRateLimit, validateEmail, checkAccountLockout, recordFailedLogin, resetLoginAttempts } from '../utils/security';
import toast from 'react-hot-toast';
import './Auth.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [failCount, setFailCount] = useState(0);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Fill all fields'); return; }
    if (!validateEmail(email)) { toast.error('Enter a valid email'); return; }
    const lockCheck = checkAccountLockout(email);
    if (lockCheck.locked) { toast.error(lockCheck.message); return; }
    const rateCheck = checkRateLimit(`login-${email}`, 5, 300000);
    if (!rateCheck.allowed) { toast.error(rateCheck.message); return; }
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      resetLoginAttempts(email);
      toast.success('Welcome back!');
      navigate('/home');
    } catch (err) {
      const lockResult = recordFailedLogin(email);
      setFailCount(c => c + 1);
      if (err.message.includes('suspended')) {
        toast.error(err.message);
      } else if (lockResult.locked) {
        toast.error('Too many failed attempts. Account locked for 15 minutes.');
      } else if (failCount >= 4) {
        toast.error('Too many failed attempts. Please reset your password.');
      } else {
        toast.error(`Invalid email or password. ${lockResult.attemptsLeft || ''} attempts left before lockout.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    const rateCheck = checkRateLimit('google-auth', 5, 60000);
    if (!rateCheck.allowed) { toast.error(rateCheck.message); return; }
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      toast.success('Welcome!');
      navigate('/home');
    } catch (err) {
      if (err.message.includes('suspended')) {
        toast.error(err.message);
      } else if (!err.message.includes('popup-closed')) {
        toast.error('Google sign-in failed');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-content">
          <div className="auth-logo">CP</div>
          <h1>Connect with your professional world</h1>
          <p>Discover opportunities, grow your network, and share your expertise — all in one place.</p>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <h2>Sign in</h2>
          <p className="auth-subtitle">Stay updated on your professional world</p>

          <button className="google-btn" onClick={handleGoogle} disabled={googleLoading}>
            {googleLoading ? <span className="spinner" /> : (
              <svg width="18" height="18" viewBox="0 0 18 18">
                <path fill="#4285F4" d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 002.38-5.88c0-.57-.05-.66-.15-1.18z"/>
                <path fill="#34A853" d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 01-7.18-2.54H1.83v2.07A8 8 0 008.98 17z"/>
                <path fill="#FBBC05" d="M4.5 10.52a4.8 4.8 0 010-3.04V5.41H1.83a8 8 0 000 7.18l2.67-2.07z"/>
                <path fill="#EA4335" d="M8.98 4.18c1.17 0 2.23.4 3.06 1.2l2.3-2.3A8 8 0 001.83 5.4L4.5 7.49a4.77 4.77 0 014.48-3.31z"/>
              </svg>
            )}
            Continue with Google
          </button>

          <div className="auth-divider"><span>or</span></div>

          <form onSubmit={handleLogin} className="auth-form">
            <div className="field">
              <label>Email</label>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="field">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--text-muted)' }}
                >
                  {showPw ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {failCount >= 3 && (
              <div style={{ padding: '10px 14px', background: '#FFF3CD', borderRadius: 8, fontSize: 13, color: '#856404' }}>
                ⚠️ Multiple failed attempts.{' '}
                <Link to="/forgot-password" style={{ color: '#0A66C2', fontWeight: 600 }}>Reset your password?</Link>
              </div>
            )}

            <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>

            <button className="btn btn-primary w-full btn-lg" type="submit" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Sign in'}
            </button>
          </form>

          <div className="auth-footer">
            New to ConnectPro? <Link to="/register">Join now</Link>
          </div>

          <div style={{ textAlign: 'center', marginTop: 12, fontSize: 12, color: 'var(--text-muted)' }}>
            By signing in, you agree to our{' '}
            <Link to="/terms" style={{ color: 'var(--primary)' }}>Terms</Link>
            {' '}and{' '}
            <Link to="/privacy" style={{ color: 'var(--primary)' }}>Privacy Policy</Link>
          </div>

          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <button
              onClick={() => navigate('/')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: 'var(--text-muted)', fontFamily: 'inherit' }}
            >
              ← Back to home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}