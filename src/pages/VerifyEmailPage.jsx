import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resendVerification, logout } from '../firebase/auth';
import { resetPassword } from '../firebase/auth';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './Auth.css';

export function VerifyEmailPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);

  const handleResend = async () => {
    setSending(true);
    try {
      await resendVerification();
      toast.success('Verification email sent!');
    } catch {
      toast.error('Could not send email. Try again.');
    } finally {
      setSending(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: '20px' }}>
      <div className="auth-card" style={{ textAlign: 'center', alignItems: 'center' }}>
        <div style={{ fontSize: '60px', marginBottom: '8px' }}>📧</div>
        <h2>Verify your email</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>
          We've sent a verification email to <strong>{currentUser?.email}</strong>.<br />
          Please click the link in the email to verify your account.
        </p>
        <button className="btn btn-primary" onClick={handleResend} disabled={sending}>
          {sending ? <span className="spinner" /> : 'Resend verification email'}
        </button>
        <button className="btn btn-ghost" onClick={handleLogout}>Sign out</button>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Already verified? <Link to="/" style={{ color: 'var(--primary)' }}>Continue to app →</Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) { toast.error('Enter your email'); return; }
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch {
      toast.error('Could not send reset email. Check your email address.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: '20px' }}>
      <div className="auth-card" style={{ alignItems: 'center' }}>
        {sent ? (
          <>
            <div style={{ fontSize: '60px' }}>✉️</div>
            <h2>Check your email</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', textAlign: 'center' }}>
              We sent a password reset link to <strong>{email}</strong>
            </p>
            <Link to="/login" className="btn btn-primary">Back to Sign In</Link>
          </>
        ) : (
          <>
            <h2>Forgot password?</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', textAlign: 'center' }}>
              Enter your email and we'll send you a link to reset your password.
            </p>
            <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="field">
                <label>Email</label>
                <input className="input" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <button className="btn btn-primary w-full" type="submit" disabled={loading}>
                {loading ? <span className="spinner" /> : 'Send reset link'}
              </button>
            </form>
            <Link to="/login" style={{ fontSize: '14px', color: 'var(--primary)' }}>← Back to Sign In</Link>
          </>
        )}
      </div>
    </div>
  );
}