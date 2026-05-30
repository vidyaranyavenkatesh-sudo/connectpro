import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import {
  collection, query, orderBy, onSnapshot, updateDoc, doc,
  deleteDoc, getDoc, serverTimestamp, addDoc
} from 'firebase/firestore';
import Avatar from '../components/shared/Avatar';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const ADMIN_UIDS = [
  'JMxcNQEKUjZgbGZf1K0m6z9phrX2',
  '6VYp8DQAfFVjY6bMxxp0rvm8SBn1',
  'RXv7rrowR7Sy3cTJtmFNi14pavJ2',
];

export default function AdminPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportProfiles, setReportProfiles] = useState({});
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!currentUser) { navigate('/'); return; }
    if (!ADMIN_UIDS.includes(currentUser.uid)) {
      toast.error('Access denied');
      navigate('/');
    }
  }, [currentUser]);

  useEffect(() => {
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, async snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setReports(data);
      setLoading(false);
      const uids = new Set();
      data.forEach(r => {
        if (r.reporterUid) uids.add(r.reporterUid);
        if (r.targetUid) uids.add(r.targetUid);
      });
      const profiles = {};
      await Promise.all([...uids].map(async uid => {
        const snap = await getDoc(doc(db, 'users', uid));
        if (snap.exists()) profiles[uid] = { id: snap.id, ...snap.data() };
      }));
      setReportProfiles(profiles);
    });
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('displayName'));
    return onSnapshot(q, snap => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, snap => {
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, snap => {
      setAuditLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, []);

  const logAction = async (action, targetId, details = '') => {
    await addDoc(collection(db, 'auditLogs'), {
      adminUid: currentUser.uid,
      action,
      targetId,
      details,
      createdAt: serverTimestamp()
    });
  };

  const handleWarnUser = async (uid) => {
    const reason = window.prompt('Enter warning reason:');
    if (!reason) return;
    const { sendAdminWarning } = await import('../firebase/services');
    await sendAdminWarning(currentUser.uid, uid, reason);
    await logAction('WARN_USER', uid, reason);
    toast.success('Warning sent to user');
  };

  const handleResolveReport = async (reportId) => {
    await updateDoc(doc(db, 'reports', reportId), { status: 'resolved', resolvedAt: serverTimestamp() });
    await logAction('RESOLVE_REPORT', reportId);
    toast.success('Report resolved');
  };

  const handleDismissReport = async (reportId) => {
    await updateDoc(doc(db, 'reports', reportId), { status: 'dismissed', resolvedAt: serverTimestamp() });
    await logAction('DISMISS_REPORT', reportId);
    toast.success('Report dismissed');
  };

  const handleBanUser = async (uid) => {
    if (!window.confirm('Are you sure you want to ban this user?')) return;
    await updateDoc(doc(db, 'users', uid), { banned: true, bannedAt: serverTimestamp() });
    await logAction('BAN_USER', uid);
    toast.success('User banned');
  };

  const handleUnbanUser = async (uid) => {
    await updateDoc(doc(db, 'users', uid), { banned: false });
    await logAction('UNBAN_USER', uid);
    toast.success('User unbanned');
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    await deleteDoc(doc(db, 'posts', postId));
    await logAction('DELETE_POST', postId);
    toast.success('Post deleted');
  };

  const handleDeleteUser = async (uid) => {
    if (!window.confirm('PERMANENTLY delete this user? This cannot be undone!')) return;
    await deleteDoc(doc(db, 'users', uid));
    await logAction('DELETE_USER', uid);
    toast.success('User deleted');
  };

  const pendingReports = reports.filter(r => r.status === 'pending');
  const filteredUsers = users.filter(u =>
    !search || u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );
  const filteredPosts = posts.filter(p =>
    !search || p.text?.toLowerCase().includes(search.toLowerCase())
  );

  if (!currentUser || !ADMIN_UIDS.includes(currentUser.uid)) return null;

  const StatCard = ({ icon, label, value, color }) => (
    <div className="card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 48, height: 48, borderRadius: 12, background: color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 26, fontWeight: 800, color }}>{value}</div>
        <div className="text-sm text-secondary">{label}</div>
      </div>
    </div>
  );

  return (
    <div className="app-layout">
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ width: 48, height: 48, background: '#CC1016', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>🛡</div>
          <div>
            <h1 style={{ fontWeight: 800, fontSize: 24 }}>Admin Panel</h1>
            <p className="text-sm text-muted">ConnectPro Administration Dashboard</p>
          </div>
          <div style={{ marginLeft: 'auto' }}>
            <span className="badge" style={{ background: '#FEE2E2', color: '#CC1016', fontSize: 12, padding: '4px 12px' }}>🔴 Admin Access</span>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
          <StatCard icon="👥" label="Total Users" value={users.length} color="#0A66C2" />
          <StatCard icon="📝" label="Total Posts" value={posts.length} color="#057642" />
          <StatCard icon="🚩" label="Pending Reports" value={pendingReports.length} color="#CC1016" />
          <StatCard icon="✅" label="Resolved" value={reports.filter(r => r.status !== 'pending').length} color="#E7A33E" />
          <StatCard icon="🚫" label="Banned Users" value={users.filter(u => u.banned).length} color="#7C3AED" />
          <StatCard icon="📋" label="Audit Logs" value={auditLogs.length} color="#057642" />
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid var(--border-light)', paddingBottom: 8, overflowX: 'auto' }}>
          {[
            { key: 'overview', label: '📊 Overview' },
            { key: 'reports', label: `🚩 Reports ${pendingReports.length > 0 ? `(${pendingReports.length})` : ''}` },
            { key: 'users', label: '👥 Users' },
            { key: 'posts', label: '📝 Posts' },
            { key: 'audit', label: '📋 Audit Log' },
          ].map(t => (
            <button key={t.key} className={`btn btn-sm ${tab === t.key ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(t.key)} style={{ whiteSpace: 'nowrap' }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Search */}
        {(tab === 'users' || tab === 'posts') && (
          <input
            className="input"
            placeholder={`🔍 Search ${tab}...`}
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ marginBottom: 16 }}
          />
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><span className="spinner spinner-lg" /></div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {tab === 'overview' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="card" style={{ padding: 20 }}>
                  <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>🚩 Recent Reports</h3>
                  {reports.slice(0, 5).length === 0 ? (
                    <div className="text-sm text-muted">No reports yet</div>
                  ) : reports.slice(0, 5).map(r => (
                    <div key={r.id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border-light)' }}>
                      <span className="badge" style={{ background: r.status === 'pending' ? '#FEE2E2' : '#E6F4EA', color: r.status === 'pending' ? '#CC1016' : '#057642', fontSize: 10, flexShrink: 0 }}>{r.status}</span>
                      <span className="text-sm truncate">{r.reason}</span>
                      <span className="text-xs text-muted" style={{ flexShrink: 0 }}>{r.createdAt?.toDate ? formatDistanceToNow(r.createdAt.toDate(), { addSuffix: true }) : ''}</span>
                    </div>
                  ))}
                </div>

                <div className="card" style={{ padding: 20 }}>
                  <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>📋 Recent Actions</h3>
                  {auditLogs.slice(0, 5).length === 0 ? (
                    <div className="text-sm text-muted">No actions yet</div>
                  ) : auditLogs.slice(0, 5).map(log => {
                    const admin = users.find(u => u.id === log.adminUid);
                    return (
                      <div key={log.id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border-light)' }}>
                        <span className="text-xs font-semibold" style={{ color: 'var(--primary)', flexShrink: 0 }}>{log.action}</span>
                        <span className="text-xs text-muted truncate">by {admin?.displayName || 'Admin'}</span>
                        <span className="text-xs text-muted" style={{ flexShrink: 0 }}>{log.createdAt?.toDate ? formatDistanceToNow(log.createdAt.toDate(), { addSuffix: true }) : ''}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="card" style={{ padding: 20 }}>
                  <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>🚫 Banned Users</h3>
                  {users.filter(u => u.banned).length === 0 ? (
                    <div className="text-sm text-muted">No banned users</div>
                  ) : users.filter(u => u.banned).map(user => (
                    <div key={user.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border-light)' }}>
                      <Avatar user={user} size="sm" />
                      <div style={{ flex: 1 }}>
                        <div className="text-sm font-semibold">{user.displayName}</div>
                        <div className="text-xs text-muted">{user.email}</div>
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={() => handleUnbanUser(user.id)}>Unban</button>
                    </div>
                  ))}
                </div>

                <div className="card" style={{ padding: 20 }}>
                  <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>📊 Quick Stats</h3>
                  {[
                    { label: 'New users today', value: users.filter(u => { const d = u.createdAt?.toDate?.(); return d && new Date() - d < 86400000; }).length },
                    { label: 'Posts today', value: posts.filter(p => { const d = p.createdAt?.toDate?.(); return d && new Date() - d < 86400000; }).length },
                    { label: 'Open to work', value: users.filter(u => u.openToWork).length },
                    { label: 'Banned users', value: users.filter(u => u.banned).length },
                    { label: 'Total connections', value: users.reduce((acc, u) => acc + (u.connections?.length || 0), 0) },
                  ].map(stat => (
                    <div key={stat.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-light)', fontSize: 14 }}>
                      <span className="text-secondary">{stat.label}</span>
                      <strong>{stat.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* REPORTS TAB */}
            {tab === 'reports' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {reports.length === 0 ? (
                  <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
                    <div className="font-semibold">No reports yet</div>
                  </div>
                ) : reports.map(report => {
                  const reporter = reportProfiles[report.reporterUid];
                  const target = reportProfiles[report.targetUid];
                  const isPending = report.status === 'pending';
                  return (
                    <div key={report.id} className="card" style={{ padding: 20, borderLeft: `4px solid ${isPending ? '#CC1016' : '#057642'}` }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                            <span className="badge" style={{ background: isPending ? '#FEE2E2' : '#E6F4EA', color: isPending ? '#CC1016' : '#057642', fontSize: 11 }}>
                              {isPending ? '🔴 Pending' : report.status === 'resolved' ? '✅ Resolved' : '❌ Dismissed'}
                            </span>
                            <span className="badge badge-primary" style={{ fontSize: 11 }}>
                              {report.type === 'post' ? '📝 Post Report' : '👤 User Report'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 12 }}>
                            <div>
                              <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Reported by</div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Avatar user={reporter} size="sm" />
                                <div>
                                  <div className="font-semibold text-sm">{reporter?.displayName || 'Unknown'}</div>
                                  <div className="text-xs text-muted">{reporter?.email}</div>
                                </div>
                              </div>
                            </div>
                            {target && (
                              <div>
                                <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Reported user</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <Avatar user={target} size="sm" />
                                  <div>
                                    <div className="font-semibold text-sm">{target?.displayName || 'Unknown'}</div>
                                    <div className="text-xs text-muted">{target?.email}</div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                          <div style={{ padding: '10px 14px', background: 'var(--bg)', borderRadius: 8, marginBottom: 10 }}>
                            <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Reason</div>
                            <div className="text-sm font-semibold">{report.reason}</div>
                          </div>
                          <div className="text-xs text-muted">
                            {report.createdAt?.toDate ? formatDistanceToNow(report.createdAt.toDate(), { addSuffix: true }) : 'Recently'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 140 }}>
                          {isPending && (
                            <>
                              <button className="btn btn-sm" style={{ background: '#057642', color: 'white', borderRadius: 99 }} onClick={() => handleResolveReport(report.id)}>✅ Resolve</button>
                              <button className="btn btn-ghost btn-sm" onClick={() => handleDismissReport(report.id)}>❌ Dismiss</button>
                              {report.targetUid && (
                                <button className="btn btn-sm" style={{ background: '#E7A33E', color: 'white', borderRadius: 99 }} onClick={() => handleWarnUser(report.targetUid)}>⚠️ Warn</button>
                              )}
                              {report.targetUid && !target?.banned && (
                                <button className="btn btn-sm" style={{ background: '#CC1016', color: 'white', borderRadius: 99 }} onClick={() => handleBanUser(report.targetUid)}>🚫 Ban User</button>
                              )}
                              {report.targetUid && target?.banned && (
                                <button className="btn btn-outline btn-sm" onClick={() => handleUnbanUser(report.targetUid)}>✅ Unban</button>
                              )}
                              {report.postId && (
                                <button className="btn btn-sm" style={{ background: '#CC1016', color: 'white', borderRadius: 99 }} onClick={() => handleDeletePost(report.postId)}>🗑 Delete Post</button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* USERS TAB */}
            {tab === 'users' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {filteredUsers.map(user => (
                  <div key={user.id} className="card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14, borderLeft: user.banned ? '4px solid #CC1016' : '4px solid transparent' }}>
                    <Avatar user={user} size="md" />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <div className="font-semibold">{user.displayName || 'No name'}</div>
                        {user.banned && <span className="badge" style={{ background: '#FEE2E2', color: '#CC1016', fontSize: 10 }}>BANNED</span>}
                        {ADMIN_UIDS.includes(user.id) && <span className="badge" style={{ background: '#FFF8E1', color: '#F57F17', fontSize: 10 }}>ADMIN</span>}
                      </div>
                      <div className="text-xs text-secondary">{user.email}</div>
                      <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                        {user.headline || 'No headline'} · {user.connections?.length || 0} connections · {user.location || 'No location'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <a href={`/profile/${user.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">View →</a>
                      {!ADMIN_UIDS.includes(user.id) && (
                        <>
                          <button className="btn btn-sm" style={{ background: '#E7A33E', color: 'white', borderRadius: 99, padding: '5px 14px', fontSize: 13 }} onClick={() => handleWarnUser(user.id)}>⚠️ Warn</button>
                          {user.banned ? (
                            <button className="btn btn-outline btn-sm" onClick={() => handleUnbanUser(user.id)}>✅ Unban</button>
                          ) : (
                            <button className="btn btn-sm" style={{ background: '#CC1016', color: 'white', borderRadius: 99, padding: '5px 14px', fontSize: 13 }} onClick={() => handleBanUser(user.id)}>🚫 Ban</button>
                          )}
                          <button className="btn btn-sm" style={{ background: '#7C3AED', color: 'white', borderRadius: 99, padding: '5px 14px', fontSize: 13 }} onClick={() => handleDeleteUser(user.id)}>🗑 Delete</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* POSTS TAB */}
            {tab === 'posts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {filteredPosts.map(post => {
                  const author = users.find(u => u.id === post.authorId);
                  return (
                    <div key={post.id} className="card" style={{ padding: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                        <Avatar user={author} size="md" />
                        <div style={{ flex: 1 }}>
                          <div className="font-semibold text-sm">{author?.displayName || 'Unknown'}</div>
                          <div className="text-xs text-muted" style={{ marginBottom: 8 }}>
                            {post.createdAt?.toDate ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'Recently'}
                          </div>
                          <p className="text-sm" style={{ lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                            {post.text?.substring(0, 200)}{post.text?.length > 200 ? '...' : ''}
                          </p>
                          {post.imageUrl && (
                            <img src={post.imageUrl} alt="" style={{ marginTop: 8, maxHeight: 120, borderRadius: 6, objectFit: 'cover' }} />
                          )}
                          <div className="text-xs text-muted" style={{ marginTop: 8 }}>
                            👍 {Object.values(post.reactions || {}).flat().length || 0} reactions · 💬 {post.comments?.length || 0} comments
                          </div>
                        </div>
                        <button className="btn btn-sm" style={{ background: '#CC1016', color: 'white', borderRadius: 99, padding: '5px 14px', fontSize: 13, flexShrink: 0 }} onClick={() => handleDeletePost(post.id)}>
                          🗑 Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* AUDIT LOG TAB */}
            {tab === 'audit' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {auditLogs.length === 0 ? (
                  <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
                    <div className="font-semibold">No audit logs yet</div>
                  </div>
                ) : auditLogs.map(log => {
                  const admin = users.find(u => u.id === log.adminUid);
                  const ACTION_COLORS = {
                    BAN_USER: '#CC1016', UNBAN_USER: '#057642',
                    DELETE_POST: '#CC1016', DELETE_USER: '#7C3AED',
                    RESOLVE_REPORT: '#057642', DISMISS_REPORT: '#E7A33E',
                    WARN_USER: '#E7A33E',
                  };
                  return (
                    <div key={log.id} className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14, borderLeft: `4px solid ${ACTION_COLORS[log.action] || 'var(--border)'}` }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: 12, color: ACTION_COLORS[log.action] || 'var(--primary)', background: (ACTION_COLORS[log.action] || '#0A66C2') + '22', padding: '2px 8px', borderRadius: 99 }}>
                            {log.action}
                          </span>
                          <span className="text-sm">by <strong>{admin?.displayName || 'Admin'}</strong></span>
                          {log.details && <span className="text-xs text-muted">— {log.details}</span>}
                        </div>
                        <div className="text-xs text-muted" style={{ marginTop: 4 }}>Target: {log.targetId}</div>
                      </div>
                      <div className="text-xs text-muted" style={{ flexShrink: 0 }}>
                        {log.createdAt?.toDate ? formatDistanceToNow(log.createdAt.toDate(), { addSuffix: true }) : 'Recently'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}