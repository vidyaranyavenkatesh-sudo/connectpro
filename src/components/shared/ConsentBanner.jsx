import React, { useState, useEffect } from 'react';

export default function ConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('connectpro_consent');
    if (!consent) setShow(true);
  }, []);

  const handleAccept = () => {
    localStorage.setItem('connectpro_consent', 'accepted');
    localStorage.setItem('connectpro_consent_date', new Date().toISOString());
    setShow(false);
  };

  const handleDecline = () => {
    localStorage.setItem('connectpro_consent', 'declined');
    setShow(false);
  };

  if (!show) return null;

  return (
    <div style={{
      position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 9999,
      background: 'var(--surface)', borderTop: '1px solid var(--border)',
      boxShadow: '0 -4px 24px rgba(0,0,0,0.12)', padding: '16px 24px',
      display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap'
    }}>
      <div style={{ flex: 1, minWidth: 280 }}>
        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>🍪 Cookie & Privacy Notice</div>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          We use essential cookies to keep you logged in and improve your experience.
          By continuing to use ConnectPro, you agree to our{' '}
          <a href="/terms" style={{ color: 'var(--primary)', fontWeight: 600 }}>Terms of Service</a>
          {' '}and{' '}
          <a href="/privacy" style={{ color: 'var(--primary)', fontWeight: 600 }}>Privacy Policy</a>.
          We never sell your data or show ads.
        </p>
      </div>
      <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
        <button
          onClick={handleDecline}
          style={{ padding: '8px 20px', borderRadius: 99, border: '1.5px solid var(--border)', background: 'transparent', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}
        >
          Decline
        </button>
        <button
          onClick={handleAccept}
          style={{ padding: '8px 20px', borderRadius: 99, background: 'var(--primary)', color: 'white', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
        >
          Accept All
        </button>
      </div>
    </div>
  );
}