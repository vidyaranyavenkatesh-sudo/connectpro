import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../shared/Avatar';

const NAV_ITEMS = [
  { path: '/', icon: '⊞', label: 'Home' },
  { path: '/network', icon: '⊕', label: 'Network' },
  { path: '/jobs', icon: '💼', label: 'Jobs' },
  { path: '/messaging', icon: '✉', label: 'Messages' },
  { path: '/analytics', icon: '📊', label: 'Analytics' },
];

export default function MobileBottomNav() {
  const { currentUser, userProfile } = useAuth();
  const location = useLocation();
  if (!currentUser) return null;
  return (
    <nav className="mobile-bottom-nav">
      {NAV_ITEMS.map(item => (
        <Link key={item.path} to={item.path} className={`mobile-nav-item ${location.pathname === item.path ? 'active' : ''}`}>
          <span className="nav-icon">{item.icon}</span>
          <span>{item.label}</span>
        </Link>
      ))}
      <Link to={`/profile/${currentUser.uid}`} className={`mobile-nav-item ${location.pathname.includes('/profile') ? 'active' : ''}`}>
        <Avatar user={userProfile || currentUser} size="xs" />
        <span>Me</span>
      </Link>
    </nav>
  );
}