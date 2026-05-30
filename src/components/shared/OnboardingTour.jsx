import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const STEPS = [
  { title: '👋 Welcome to ConnectPro!', desc: 'Let\'s take a quick tour to get you started. This will only take 30 seconds!', target: null },
  { title: '🏠 Your Feed', desc: 'This is your home feed. See posts from your connections. Share posts, polls, and stories!', target: '/home' },
  { title: '👥 Build your Network', desc: 'Connect with professionals in your field. Send connection requests and grow your network.', target: '/network' },
  { title: '💼 Find Jobs', desc: 'Browse job opportunities, apply with one click, and track all applications in one place.', target: '/jobs' },
  { title: '💬 Start Messaging', desc: 'Message your connections directly. Create group chats and even start video calls!', target: '/messaging' },
  { title: '📊 Track your Growth', desc: 'See who viewed your profile, track post performance, and understand your network growth.', target: '/analytics' },
  { title: '✅ You\'re all set!', desc: 'Complete your profile to get more visibility — add your experience, skills, and a profile photo!', target: '/home' },
];

export default function OnboardingTour({ onFinish }) {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      localStorage.setItem('connectpro_onboarded', 'true');
      onFinish();
      return;
    }
    const next = STEPS[step + 1];
    if (next.target) navigate(next.target);
    setStep(s => s + 1);
  };

  const handleSkip = () => {
    localStorage.setItem('connectpro_onboarded', 'true');
    onFinish();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: 24, pointerEvents: 'none' }}>
      <div style={{ background: 'var(--surface)', borderRadius: 20, boxShadow: '0 12px 48px rgba(0,0,0,0.2)', padding: 24, maxWidth: 420, width: '100%', pointerEvents: 'all', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {STEPS.map((_, i) => (
              <div key={i} style={{ width: i === step ? 20 : 6, height: 6, borderRadius: 99, background: i === step ? 'var(--primary)' : i < step ? 'var(--secondary)' : 'var(--border)', transition: 'all .3s' }} />
            ))}
          </div>
          <button onClick={handleSkip} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: 'var(--text-muted)', fontFamily: 'inherit' }}>Skip tour</button>
        </div>
        <h3 style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>{current.title}</h3>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20 }}>{current.desc}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{step + 1} of {STEPS.length}</span>
          <button className="btn btn-primary btn-sm" onClick={handleNext}>
            {isLast ? '🚀 Get Started' : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  );
}