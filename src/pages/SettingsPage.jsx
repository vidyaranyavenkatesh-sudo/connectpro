import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { logout } from '../firebase/auth';
import { updateUserProfile, getLoginActivity } from '../firebase/services';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { formatDistanceToNow } from 'date-fns';
import Avatar from '../components/shared/Avatar';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

function LoginActivityList({ uid }) {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = getLoginActivity(uid, (data) => {
      setActivity(data);
      setLoading(false);
    });
    return unsub;
  }, [uid]);

  const METHOD_ICONS = { email: '📧', google: '🔵', register: '✨' };
  const OS_ICONS = { Windows: '🪟', MacOS: '🍎', Linux: '🐧', Android: '🤖', iOS: '📱', Unknown: '💻' };

  if (loading) return <div style={{ textAlign: 'center', padding: 20 }}><span className="spinner" /></div>;
  if (activity.length === 0) return <div className="text-sm text-muted">No login activity recorded yet.</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {activity.map(a => (
        <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 24 }}>{OS_ICONS[a.os] || '💻'}</div>
          <div style={{ flex: 1 }}>
            <div className="text-sm font-semibold">
              {METHOD_ICONS[a.method] || '🔐'} {a.type === 'register' ? 'Account created' : 'Signed in'} via {a.method}
            </div>
            <div className="text-xs text-muted">{a.browser} on {a.os}</div>
          </div>
          <div className="text-xs text-muted">
            {a.createdAt?.toDate ? formatDistanceToNow(a.createdAt.toDate(), { addSuffix: true }) : 'Recently'}
          </div>
        </div>
      ))}
    </div>
  );
}

function BlockedUsersList({ blockedUids, currentUser, onUnblock }) {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (!blockedUids?.length) { setUsers([]); return; }
    import('../firebase/services').then(({ getUserProfile }) => {
      Promise.all(blockedUids.map(uid => getUserProfile(uid))).then(profiles => {
        setUsers(profiles.filter(Boolean));
      });
    });
  }, [blockedUids]);

  const handleUnblock = async (uid) => {
    const { unblockUser } = await import('../firebase/services');
    await unblockUser(currentUser.uid, uid);
    toast.success('User unblocked');
    onUnblock();
  };

  if (users.length === 0) return (
    <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
      <div className="font-semibold">No blocked users</div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {users.map(user => (
        <div key={user.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: 'var(--bg)', borderRadius: 8 }}>
          <Avatar user={user} size="md" />
          <div style={{ flex: 1 }}>
            <div className="font-semibold text-sm">{user.displayName}</div>
            <div className="text-xs text-muted">{user.headline || 'Member'}</div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => handleUnblock(user.id)}>Unblock</button>
        </div>
      ))}
    </div>
  );
}

function LegalItem({ icon, title, desc, path }) {
  return (
    <div
      onClick={() => window.open(path, '_blank')}
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        padding: 16, background: 'var(--bg)', borderRadius: 8,
        border: '1px solid var(--border)', cursor: 'pointer',
        transition: 'background 0.1s',
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--border-light)'}
      onMouseLeave={e => e.currentTarget.style.background = 'var(--bg)'}
    >
      <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div className="font-semibold text-sm">{title}</div>
        <div className="text-xs text-muted" style={{ marginTop: 2 }}>{desc}</div>
      </div>
      <span style={{ color: 'var(--text-muted)', fontSize: 18 }}>→</span>
    </div>
  );
}

export default function SettingsPage() {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('account');
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(document.documentElement.getAttribute('data-theme') === 'dark');

  const [privacy, setPrivacy] = useState({
    profileVisibility: userProfile?.privacy?.profileVisibility || 'everyone',
    connectionVisibility: userProfile?.privacy?.connectionVisibility || 'connections',
    activityStatus: userProfile?.privacy?.activityStatus ?? true,
    showEmail: userProfile?.privacy?.showEmail ?? false,
    showPhone: userProfile?.privacy?.showPhone ?? false,
  });

  const [notifSettings, setNotifSettings] = useState({
    connectionRequests: userProfile?.notifications?.connectionRequests ?? true,
    messages: userProfile?.notifications?.messages ?? true,
    postLikes: userProfile?.notifications?.postLikes ?? true,
    postComments: userProfile?.notifications?.postComments ?? true,
    jobAlerts: userProfile?.notifications?.jobAlerts ?? true,
    profileViews: userProfile?.notifications?.profileViews ?? true,
    follows: userProfile?.notifications?.follows ?? true,
    applicationUpdates: userProfile?.notifications?.applicationUpdates ?? true,
  });

  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [savingNotif, setSavingNotif] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPw !== pwForm.confirm) { toast.error('Passwords do not match'); return; }
    if (pwForm.newPw.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setPwLoading(true);
    try {
      const cred = EmailAuthProvider.credential(currentUser.email, pwForm.current);
      await reauthenticateWithCredential(currentUser, cred);
      await updatePassword(currentUser, pwForm.newPw);
      toast.success('Password updated!');
      setPwForm({ current: '', newPw: '', confirm: '' });
    } catch (err) {
      toast.error(err.message.includes('wrong-password') ? 'Current password is incorrect' : 'Failed to update password');
    } finally {
      setPwLoading(false);
    }
  };

  const handleToggleDark = () => {
    const newTheme = darkMode ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    setDarkMode(!darkMode);
  };

  const handleToggleOpenToWork = async () => {
    await updateUserProfile(currentUser.uid, { openToWork: !userProfile?.openToWork });
    refreshProfile();
    toast.success(userProfile?.openToWork ? 'Open to Work removed' : 'Open to Work enabled!');
  };

  const handleToggleBadge = async (badge) => {
    const badges = userProfile?.badges || [];
    const newBadges = badges.includes(badge) ? badges.filter(b => b !== badge) : [...badges, badge];
    await updateUserProfile(currentUser.uid, { badges: newBadges });
    refreshProfile();
  };

  const handleSavePrivacy = async () => {
    setSavingPrivacy(true);
    try {
      await updateUserProfile(currentUser.uid, { privacy });
      refreshProfile();
      toast.success('Privacy settings saved!');
    } catch {
      toast.error('Failed to save privacy settings');
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleSaveNotifications = async () => {
    setSavingNotif(true);
    try {
      await updateUserProfile(currentUser.uid, { notifications: notifSettings });
      refreshProfile();
      toast.success('Notification settings saved!');
    } catch {
      toast.error('Failed to save notification settings');
    } finally {
      setSavingNotif(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleExportData = async () => {
    try {
      const { getUserProfile, getUserPosts } = await import('../firebase/services');
      const profile = await getUserProfile(currentUser.uid);
      let posts = [];
      const unsub = getUserPosts(currentUser.uid, (p) => { posts = p; });
      setTimeout(() => {
        unsub();
        const data = { profile, posts, exportedAt: new Date().toISOString() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `connectpro-data-${currentUser.uid}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Data exported!');
      }, 1500);
    } catch {
      toast.error('Failed to export data');
    }
  };

  const handleDeleteAccount = async () => {
    const password = window.prompt('Enter your password to confirm account deletion:');
    if (!password) return;
    if (!window.confirm('Are you absolutely sure? This will permanently delete your account and all your data!')) return;
    try {
      const { deleteAccount } = await import('../firebase/auth');
      await deleteAccount(password);
      toast.success('Account deleted');
      navigate('/login');
    } catch (err) {
      toast.error(err.message.includes('wrong-password') ? 'Wrong password' : 'Failed to delete account');
    }
  };

  const Toggle = ({ on, onClick }) => (
    <div
      onClick={onClick}
      style={{ width: 44, height: 24, background: on ? 'var(--secondary)' : 'var(--border)', borderRadius: 99, position: 'relative', cursor: 'pointer', transition: 'background 0.2s', flexShrink: 0 }}
    >
      <div style={{ position: 'absolute', width: 18, height: 18, background: 'white', borderRadius: '50%', top: 3, left: on ? 23 : 3, transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
    </div>
  );

  return (
    <div className="app-layout">
      <div className="page-container two-col" style={{ maxWidth: 800 }}>
        <div className="card" style={{ padding: 8 }}>
          {[
            { key: 'account', label: '👤 Account' },
            { key: 'security', label: '🔐 Security' },
            { key: 'appearance', label: '🎨 Appearance' },
            { key: 'career', label: '💼 Career' },
            { key: 'privacy', label: '🔒 Privacy' },
            { key: 'notifications', label: '🔔 Notifications' },
            { key: 'blocked', label: '🚫 Blocked' },
            { key: 'data', label: '📦 My Data' },
            { key: 'legal', label: '📜 Legal' },
          ].map(t => (
            <button key={t.key} className={`settings-tab-item ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
          <div className="divider" />
          <button className="settings-tab-item danger" onClick={handleLogout}>🚪 Sign Out</button>
        </div>

        <div className="card" style={{ padding: 24 }}>

          {tab === 'account' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>Account</h2>
              <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div className="text-sm font-semibold text-secondary" style={{ marginBottom: 4 }}>Email address</div>
                <div>{currentUser?.email}</div>
                <div className="text-xs text-muted" style={{ marginTop: 4 }}>
                  {currentUser?.emailVerified ? '✅ Verified' : '⚠️ Not verified'}
                </div>
              </div>
              <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div className="text-sm font-semibold text-secondary" style={{ marginBottom: 4 }}>Sign-in method</div>
                <div className="text-sm">{currentUser?.providerData?.[0]?.providerId === 'google.com' ? '🔵 Google' : '📧 Email & Password'}</div>
              </div>
              <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div className="text-sm font-semibold text-secondary" style={{ marginBottom: 4 }}>Account created</div>
                <div className="text-sm">{currentUser?.metadata?.creationTime ? new Date(currentUser.metadata.creationTime).toLocaleDateString() : 'Unknown'}</div>
              </div>
            </div>
          )}

          {tab === 'security' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>Security</h2>
              {currentUser?.providerData?.[0]?.providerId === 'google.com' ? (
                <div style={{ padding: 24, background: 'var(--bg)', borderRadius: 8, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>🔵</div>
                  <div className="font-semibold">Signed in with Google</div>
                  <div className="text-sm" style={{ marginTop: 8 }}>Password management is handled by your Google account.</div>
                </div>
              ) : (
                <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 380 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700 }}>Change Password</h3>
                  <div className="field">
                    <label>Current Password</label>
                    <input type="password" className="input" value={pwForm.current} onChange={e => setPwForm(f => ({ ...f, current: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label>New Password</label>
                    <input type="password" className="input" value={pwForm.newPw} onChange={e => setPwForm(f => ({ ...f, newPw: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label>Confirm New Password</label>
                    <input type="password" className="input" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} />
                  </div>
                  <button className="btn btn-primary" type="submit" disabled={pwLoading}>
                    {pwLoading ? <span className="spinner" /> : 'Update Password'}
                  </button>
                </form>
              )}
            </div>
          )}

          {tab === 'appearance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>Appearance</h2>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div>
                  <div className="font-semibold text-sm">🌙 Dark Mode</div>
                  <div className="text-xs text-muted">Switch between light and dark theme</div>
                </div>
                <Toggle on={darkMode} onClick={handleToggleDark} />
              </div>
            </div>
          )}

          {tab === 'career' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>Career</h2>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div>
                  <div className="font-semibold text-sm">🟢 Open to Work</div>
                  <div className="text-xs text-muted">Show recruiters you're available</div>
                </div>
                <Toggle on={!!userProfile?.openToWork} onClick={handleToggleOpenToWork} />
              </div>
              <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div className="font-semibold text-sm" style={{ marginBottom: 12 }}>🏆 Profile Badges</div>
                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  {['Top Voice', 'Hiring', 'Creator', 'Mentor', 'Innovator'].map(badge => {
                    const hasBadge = userProfile?.badges?.includes(badge);
                    return (
                      <button key={badge} onClick={() => handleToggleBadge(badge)}
                        style={{ padding: '6px 14px', borderRadius: 99, fontSize: 13, fontWeight: 600, border: '1.5px solid var(--border)', cursor: 'pointer', background: hasBadge ? '#FFF8E1' : 'transparent', color: hasBadge ? '#F57F17' : 'var(--text-secondary)', transition: 'all 0.15s' }}>
                        {hasBadge ? '✓ ' : '+ '}{badge}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>Privacy</h2>
              <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div className="font-semibold text-sm" style={{ marginBottom: 8 }}>👁 Profile Visibility</div>
                <div className="text-xs text-muted" style={{ marginBottom: 10 }}>Who can see your profile</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['everyone', 'connections', 'only_me'].map(opt => (
                    <button key={opt} onClick={() => setPrivacy(p => ({ ...p, profileVisibility: opt }))}
                      style={{ padding: '6px 14px', borderRadius: 99, fontSize: 12, fontWeight: 600, border: '1.5px solid var(--border)', cursor: 'pointer', background: privacy.profileVisibility === opt ? 'var(--primary)' : 'transparent', color: privacy.profileVisibility === opt ? 'white' : 'var(--text-secondary)' }}>
                      {opt === 'everyone' ? '🌍 Everyone' : opt === 'connections' ? '👥 Connections' : '🔒 Only Me'}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div className="font-semibold text-sm" style={{ marginBottom: 8 }}>👥 Connection Visibility</div>
                <div className="text-xs text-muted" style={{ marginBottom: 10 }}>Who can see your connections</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['everyone', 'connections', 'only_me'].map(opt => (
                    <button key={opt} onClick={() => setPrivacy(p => ({ ...p, connectionVisibility: opt }))}
                      style={{ padding: '6px 14px', borderRadius: 99, fontSize: 12, fontWeight: 600, border: '1.5px solid var(--border)', cursor: 'pointer', background: privacy.connectionVisibility === opt ? 'var(--primary)' : 'transparent', color: privacy.connectionVisibility === opt ? 'white' : 'var(--text-secondary)' }}>
                      {opt === 'everyone' ? '🌍 Everyone' : opt === 'connections' ? '👥 Connections' : '🔒 Only Me'}
                    </button>
                  ))}
                </div>
              </div>
              {[
                { key: 'activityStatus', label: '🟢 Activity Status', desc: "Show when you're online" },
                { key: 'showEmail', label: '📧 Show Email', desc: 'Let others see your email' },
                { key: 'showPhone', label: '📱 Show Phone', desc: 'Let others see your phone number' },
              ].map(item => (
                <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                  <div>
                    <div className="font-semibold text-sm">{item.label}</div>
                    <div className="text-xs text-muted">{item.desc}</div>
                  </div>
                  <Toggle on={privacy[item.key]} onClick={() => setPrivacy(p => ({ ...p, [item.key]: !p[item.key] }))} />
                </div>
              ))}
              <button className="btn btn-primary" onClick={handleSavePrivacy} disabled={savingPrivacy}>
                {savingPrivacy ? <span className="spinner" /> : '💾 Save Privacy Settings'}
              </button>
            </div>
          )}

          {tab === 'notifications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>Notifications</h2>
              <p className="text-sm text-muted">Choose what notifications you want to receive</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { key: 'connectionRequests', label: '🤝 Connection Requests', desc: 'When someone sends you a connection request' },
                  { key: 'messages', label: '✉️ Messages', desc: 'When you receive a new message' },
                  { key: 'postLikes', label: '👍 Post Reactions', desc: 'When someone reacts to your post' },
                  { key: 'postComments', label: '💬 Post Comments', desc: 'When someone comments on your post' },
                  { key: 'jobAlerts', label: '💼 Job Alerts', desc: 'New job postings matching your profile' },
                  { key: 'profileViews', label: '👁 Profile Views', desc: 'When someone views your profile' },
                  { key: 'follows', label: '👤 Follows', desc: 'When someone follows you' },
                  { key: 'applicationUpdates', label: '📋 Application Updates', desc: 'When your job application status changes' },
                ].map(item => (
                  <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: 'var(--bg)', borderRadius: 8 }}>
                    <div>
                      <div className="font-semibold text-sm">{item.label}</div>
                      <div className="text-xs text-muted" style={{ marginTop: 2 }}>{item.desc}</div>
                    </div>
                    <Toggle on={notifSettings[item.key]} onClick={() => setNotifSettings(p => ({ ...p, [item.key]: !p[item.key] }))} />
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" onClick={handleSaveNotifications} disabled={savingNotif}>
                {savingNotif ? <span className="spinner" /> : '💾 Save Notification Settings'}
              </button>
            </div>
          )}

          {tab === 'blocked' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>Blocked Users</h2>
              <p className="text-sm text-muted">Blocked users cannot see your profile, message you, or appear in your feed.</p>
              <BlockedUsersList
                blockedUids={userProfile?.blockedUsers || []}
                currentUser={currentUser}
                onUnblock={refreshProfile}
              />
            </div>
          )}

          {tab === 'data' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>My Data</h2>
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>🔐 Login Activity</h3>
                <p className="text-sm text-muted" style={{ marginBottom: 14 }}>Recent sign-ins to your account</p>
                <LoginActivityList uid={currentUser.uid} />
              </div>
              <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 8 }}>
                <div className="font-semibold text-sm" style={{ marginBottom: 4 }}>📥 Export Your Data</div>
                <div className="text-xs text-muted" style={{ marginBottom: 12 }}>Download a copy of all your ConnectPro data</div>
                <button className="btn btn-outline btn-sm" onClick={handleExportData}>📥 Download My Data</button>
              </div>
              <div style={{ padding: 16, background: '#FEF2F2', borderRadius: 8, border: '1px solid #FECACA' }}>
                <div className="font-semibold text-sm" style={{ marginBottom: 4, color: '#CC1016' }}>⚠️ Delete Account</div>
                <div className="text-xs text-muted" style={{ marginBottom: 12 }}>Permanently delete your account and all data. This cannot be undone.</div>
                <button className="btn btn-sm" style={{ background: '#CC1016', color: 'white', borderRadius: 99 }} onClick={handleDeleteAccount}>
                  🗑 Delete My Account
                </button>
              </div>
            </div>
          )}

          {tab === 'legal' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>Legal</h2>
              <p className="text-sm text-muted">Review our legal documents and policies</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <LegalItem icon="📋" title="Terms of Service" desc="Rules and guidelines for using ConnectPro" path="/terms" />
                <LegalItem icon="🔒" title="Privacy Policy" desc="How we collect, use and protect your data" path="/privacy" />
                <LegalItem icon="🍪" title="Cookie Policy" desc="How we use cookies and tracking" path="/privacy" />
                <LegalItem icon="⚖️" title="GDPR Rights" desc="Your rights under GDPR if you are in the EU" path="/privacy" />
              </div>
              <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
                <div className="font-semibold text-sm" style={{ marginBottom: 8 }}>🍪 Cookie Consent</div>
                <div className="text-xs text-muted" style={{ marginBottom: 12 }}>
                  Current consent status:{' '}
                  <strong style={{ color: localStorage.getItem('connectpro_consent') === 'accepted' ? '#057642' : '#CC1016' }}>
                    {localStorage.getItem('connectpro_consent') === 'accepted'
                      ? '✅ Accepted'
                      : localStorage.getItem('connectpro_consent') === 'declined'
                        ? '❌ Declined'
                        : '⏳ Not set'}
                  </strong>
                </div>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    localStorage.removeItem('connectpro_consent');
                    localStorage.removeItem('connectpro_consent_date');
                    toast.success('Consent reset — refresh to see the banner again');
                  }}
                >
                  🔄 Reset Cookie Consent
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}