import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerWithEmail, loginWithGoogle } from '../firebase/auth';
import { checkRateLimit, validateEmail, validatePassword } from '../utils/security';
import toast from 'react-hot-toast';
import './Auth.css';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const pwCheck = form.password ? validatePassword(form.password) : null;
  const strengthColors = ['', '#CC1016', '#E7A33E', '#E7A33E', '#057642', '#057642'];
  const strengthLabels = ['', 'Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];

  const handleRegister = async (e) => {
    e.preventDefault();
    const rateCheck = checkRateLimit('register', 5, 60000);
    if (!rateCheck.allowed) { toast.error(rateCheck.message); return; }
    if (!form.name.trim()) { toast.error('Enter your name'); return; }
    if (!validateEmail(form.email)) { toast.error('Enter a valid email'); return; }
    if (!pwCheck?.valid) { toast.error('Password is too weak. Add uppercase, number or special character.'); return; }
    if (!termsAccepted) { toast.error('Please accept the Terms of Service to continue'); return; }
    setLoading(true);
    try {
      await registerWithEmail(form.email, form.password, form.name.trim());
      toast.success('Account created! Please verify your email.');
      navigate('/verify-email');
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        toast.error('An account with this email already exists');
      } else {
        toast.error(err.message || 'Registration failed');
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
      toast.success('Welcome to ConnectPro!');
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
          <h1>Join your professional community</h1>
          <p>Build your network, find opportunities, and grow your career — all for free.</p>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <h2>Create account</h2>
          <p className="auth-subtitle">Start your professional journey today</p>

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

          <form onSubmit={handleRegister} className="auth-form">
            <div className="field">
              <label>Full Name</label>
              <input
                className="input"
                type="text"
                placeholder="Jane Smith"
                value={form.name}
                onChange={set('name')}
                autoComplete="name"
              />
            </div>
            <div className="field">
              <label>Email</label>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={set('email')}
                autoComplete="email"
              />
            </div>
            <div className="field">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={set('password')}
                  autoComplete="new-password"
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

              {pwCheck && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                    {[1, 2, 3, 4, 5].map(i => (
                      <div
                        key={i}
                        style={{
                          flex: 1, height: 3, borderRadius: 99,
                          background: i <= pwCheck.score ? strengthColors[pwCheck.score] : 'var(--border)',
                          transition: 'background .3s'
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ fontSize: 11, color: strengthColors[pwCheck.score], fontWeight: 600 }}>
                    {strengthLabels[pwCheck.score]}
                  </div>
                </div>
              )}
            </div>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, cursor: 'pointer', lineHeight: 1.5 }}>
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={e => setTermsAccepted(e.target.checked)}
                style={{ marginTop: 2, flexShrink: 0, width: 16, height: 16, cursor: 'pointer' }}
              />
              <span style={{ color: 'var(--text-secondary)' }}>
                I agree to the{' '}
                <Link to="/terms" target="_blank" style={{ color: 'var(--primary)', fontWeight: 600 }}>Terms of Service</Link>
                {' '}and{' '}
                <Link to="/privacy" target="_blank" style={{ color: 'var(--primary)', fontWeight: 600 }}>Privacy Policy</Link>
              </span>
            </label>

            <button
              className="btn btn-primary w-full btn-lg"
              type="submit"
              disabled={loading || !termsAccepted}
              style={{ opacity: !termsAccepted ? 0.6 : 1 }}
            >
              {loading ? <span className="spinner" /> : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer">
            Already on ConnectPro? <Link to="/login">Sign in</Link>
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