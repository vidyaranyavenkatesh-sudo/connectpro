import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { logout } from '../../firebase/auth';
import {
  getNotifications, getUnreadMessageCount,
  setOnlineStatus, searchUsers
} from '../../firebase/services';
import Avatar from '../shared/Avatar';
import toast from 'react-hot-toast';
import './Navbar.css';

const ADMIN_UIDS = [
  'JMxcNQEKUjZgbGZf1K0m6z9phrX2',
  '6VYp8DQAfFVjY6bMxxp0rvm8SBn1',
  'RXv7rrowR7Sy3cTJtmFNi14pavJ2',
];

const NAV_ITEMS = [
  { path: '/', icon: '⊞', label: 'Home' },
  { path: '/network', icon: '⊕', label: 'Network' },
  { path: '/jobs', icon: '💼', label: 'Jobs' },
  { path: '/messaging', icon: '✉', label: 'Messaging' },
  { path: '/notifications', icon: '🔔', label: 'Notifications' },
  { path: '/analytics', icon: '📊', label: 'Analytics' },
];

export default function Navbar() {
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [locationFilter, setLocationFilter] = useState('');
  const [headlineFilter, setHeadlineFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [msgCount, setMsgCount] = useState(0);
  const searchRef = useRef();
  const profileRef = useRef();

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getNotifications(currentUser.uid, (notifs) => {
      setNotifCount(notifs.filter(n => !n.read).length);
    });
    setOnlineStatus(currentUser.uid, true);
    const handleUnload = () => setOnlineStatus(currentUser.uid, false);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      unsub();
      setOnlineStatus(currentUser.uid, false);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getUnreadMessageCount(currentUser.uid, setMsgCount);
    return unsub;
  }, [currentUser]);

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
        setShowFilters(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (q.length < 2) { setSearchResults([]); return; }
    const results = await searchUsers(q, { location: locationFilter, headline: headlineFilter });
    setSearchResults(results.filter(u => u.id !== currentUser?.uid));
    setSearchOpen(true);
  };

  const handleFilterSearch = async () => {
    if (!searchQuery && !locationFilter && !headlineFilter) return;
    const results = await searchUsers(searchQuery, { location: locationFilter, headline: headlineFilter });
    setSearchResults(results.filter(u => u.id !== currentUser?.uid));
    setSearchOpen(true);
  };

  const handleLogout = async () => {
    await setOnlineStatus(currentUser.uid, false);
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  if (!currentUser) return null;

  const isAdmin = ADMIN_UIDS.includes(currentUser?.uid);

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">
          <div className="logo-icon">CP</div>
          <span className="logo-text">ConnectPro</span>
        </Link>

        <div className="navbar-search" ref={searchRef}>
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            placeholder="Search people, jobs..."
            value={searchQuery}
            onChange={e => handleSearch(e.target.value)}
            onFocus={() => { searchResults.length && setSearchOpen(true); }}
          />
          <button
            style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--text-muted)' }}
            onClick={() => setShowFilters(!showFilters)}
            title="Filters"
          >⚙️</button>

          {showFilters && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 12, zIndex: 200, boxShadow: 'var(--shadow-md)', marginTop: 4 }}>
              <div className="field" style={{ marginBottom: 8 }}>
                <label style={{ fontSize: 12 }}>Filter by location</label>
                <input className="input" placeholder="e.g. Chennai, India" value={locationFilter} onChange={e => setLocationFilter(e.target.value)} style={{ padding: '6px 10px', fontSize: 13 }} />
              </div>
              <div className="field" style={{ marginBottom: 8 }}>
                <label style={{ fontSize: 12 }}>Filter by headline</label>
                <input className="input" placeholder="e.g. Software Engineer" value={headlineFilter} onChange={e => setHeadlineFilter(e.target.value)} style={{ padding: '6px 10px', fontSize: 13 }} />
              </div>
              <button className="btn btn-primary btn-sm w-full" onClick={() => { handleFilterSearch(); setShowFilters(false); }}>Apply Filters</button>
              <button className="btn btn-ghost btn-sm w-full" style={{ marginTop: 4 }} onClick={() => { setLocationFilter(''); setHeadlineFilter(''); setShowFilters(false); }}>Clear</button>
            </div>
          )}

          {searchOpen && searchResults.length > 0 && (
            <div className="search-dropdown">
              {searchResults.map(user => (
                <div key={user.id} className="search-result" onClick={() => {
                  navigate(`/profile/${user.id}`);
                  setSearchOpen(false);
                  setSearchQuery('');
                  setShowFilters(false);
                }}>
                  <Avatar user={user} size="sm" />
                  <div>
                    <div className="font-semibold text-sm">{user.displayName}</div>
                    <div className="text-xs text-muted truncate">{user.headline || 'Member'}{user.location ? ` · ${user.location}` : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {searchOpen && searchResults.length === 0 && searchQuery.length >= 2 && (
            <div className="search-dropdown">
              <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No results found</div>
            </div>
          )}
        </div>

        <div className="navbar-nav">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.path === '/notifications' && notifCount > 0 && (
                <span className="nav-badge">{notifCount > 9 ? '9+' : notifCount}</span>
              )}
              {item.path === '/messaging' && msgCount > 0 && (
                <span className="nav-badge">{msgCount > 9 ? '9+' : msgCount}</span>
              )}
              <span className="nav-label">{item.label}</span>
            </Link>
          ))}

          <div className="dropdown" ref={profileRef}>
            <button className="nav-item nav-profile" onClick={() => setProfileOpen(!profileOpen)}>
              <div style={{ position: 'relative' }}>
                <Avatar user={userProfile || currentUser} size="sm" />
                <div style={{ position: 'absolute', bottom: 0, right: 0, width: 8, height: 8, background: '#22c55e', borderRadius: '50%', border: '1.5px solid white' }} />
              </div>
              <span className="nav-label">Me ▾</span>
            </button>
            {profileOpen && (
              <div className="dropdown-menu profile-dropdown">
                <div className="profile-dropdown-header">
                  <Avatar user={userProfile || currentUser} size="md" />
                  <div>
                    <div className="font-semibold">{userProfile?.displayName || currentUser.displayName}</div>
                    <div className="text-xs text-muted">{userProfile?.headline || 'Member'}</div>
                  </div>
                </div>
                <div className="divider" />
                <Link to={`/profile/${currentUser.uid}`} className="dropdown-item" onClick={() => setProfileOpen(false)}>
                  👤 View Profile
                </Link>
                <Link to="/analytics" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                  📊 Analytics
                </Link>
                <Link to="/settings" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                  ⚙️ Settings
                </Link>
                {isAdmin && (
                  <>
                    <div className="divider" />
                    <Link to="/admin" className="dropdown-item" onClick={() => setProfileOpen(false)} style={{ color: '#CC1016', fontWeight: 700 }}>
                      🛡 Admin Panel
                    </Link>
                  </>
                )}
                <div className="divider" />
                <div className="dropdown-item danger" onClick={handleLogout}>
                  🚪 Sign Out
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}