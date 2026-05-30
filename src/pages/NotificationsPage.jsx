import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getNotifications, markNotificationRead, markAllNotificationsRead,
  getUserProfile, acceptConnectionRequest, declineConnectionRequest
} from '../firebase/services';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';
import Avatar from '../components/shared/Avatar';
import toast from 'react-hot-toast';
import './NotificationsPage.css';

const NOTIF_ICONS = {
  connection_request: '🤝',
  connection_accepted: '✅',
  post_like: '👍',
  post_comment: '💬',
  follow: '👤',
  incoming_call: '📹',
  application_update: '💼',
  admin_warning: '⚠️',
  suspicious_login: '🔐',
  default: '🔔',
};

const STATUS_COLORS = {
  screening: '#E7A33E',
  interview: '#7C3AED',
  offer: '#057642',
  rejected: '#CC1016',
  applied: '#0A66C2',
};

const STATUS_ICONS = {
  screening: '🔍',
  interview: '🎯',
  offer: '🎉',
  rejected: '❌',
  applied: '📝',
};

const getPlatformName = (link) => {
  if (!link) return '📹 Video call';
  if (link.includes('zoom.us')) return '🔵 Zoom call';
  if (link.includes('teams.microsoft')) return '🟣 Microsoft Teams call';
  if (link.includes('meet.google')) return '🔴 Google Meet call';
  if (link.includes('talky.io')) return '🟢 Talky video call';
  if (link.includes('whereby')) return '🟡 Whereby call';
  if (link.includes('skype')) return '🔵 Skype call';
  if (link.includes('webex')) return '🔵 Webex call';
  if (link.includes('discord')) return '🟣 Discord call';
  if (link.includes('jit.si') || link.includes('8x8')) return '🟢 Jitsi call';
  return '📹 Video call';
};

function NotifItem({ notif, currentUser, onAction }) {
  const [fromUser, setFromUser] = useState(null);
  const [actionDone, setActionDone] = useState(false);

  const timeAgo = notif.createdAt?.toDate
    ? formatDistanceToNow(notif.createdAt.toDate(), { addSuffix: true })
    : 'Recently';

  useEffect(() => {
    if (notif.fromUid && notif.fromUid !== currentUser.uid) {
      getUserProfile(notif.fromUid).then(setFromUser);
    }
  }, [notif.fromUid]);

  const handleAccept = async () => {
    await acceptConnectionRequest(currentUser.uid, notif.fromUid);
    await markNotificationRead(notif.id);
    setActionDone(true);
    toast.success('Connected!');
    onAction();
  };

  const handleDecline = async () => {
    await declineConnectionRequest(currentUser.uid, notif.fromUid);
    await markNotificationRead(notif.id);
    setActionDone(true);
    toast.success('Request declined');
    onAction();
  };

  const handleClick = async () => {
    if (!notif.read) await markNotificationRead(notif.id);
  };

  return (
    <div className={`notif-item ${!notif.read ? 'unread' : ''}`} onClick={handleClick}>
      <div className="notif-icon-wrap">
        {fromUser
          ? <Avatar user={fromUser} size="md" />
          : <span className="notif-icon">{NOTIF_ICONS[notif.type] || NOTIF_ICONS.default}</span>
        }
        <span className="notif-type-badge">{NOTIF_ICONS[notif.type] || NOTIF_ICONS.default}</span>
      </div>

      <div style={{ flex: 1 }}>
        <div className="text-sm">
          <strong>{fromUser?.displayName || notif.fromName || 'ConnectPro'}</strong>{' '}
          {notif.message || 'interacted with you'}
        </div>
        <div className="text-xs text-muted" style={{ marginTop: 3 }}>{timeAgo}</div>

        {notif.type === 'connection_request' && !actionDone && (
          <div className="flex gap-2" style={{ marginTop: 10 }}>
            <button className="btn btn-primary btn-sm" onClick={e => { e.stopPropagation(); handleAccept(); }}>✓ Accept</button>
            <button className="btn btn-outline btn-sm" onClick={e => { e.stopPropagation(); handleDecline(); }}>✕ Decline</button>
          </div>
        )}
        {notif.type === 'connection_request' && actionDone && (
          <div className="text-xs text-muted" style={{ marginTop: 8 }}>✓ Request handled</div>
        )}

        {notif.type === 'connection_accepted' && (
          <div style={{ marginTop: 8 }}>
            <Link to={`/profile/${notif.fromUid}`} className="btn btn-outline btn-sm" onClick={e => e.stopPropagation()}>
              View Profile →
            </Link>
          </div>
        )}

        {notif.type === 'incoming_call' && (
          <div style={{ marginTop: 10 }}>
            <div style={{ padding: '12px 16px', background: 'linear-gradient(135deg, #22c55e, #16a34a)', borderRadius: 10, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ fontSize: 28 }}>📹</div>
              <div>
                <div style={{ color: 'white', fontWeight: 700, fontSize: 14 }}>{fromUser?.displayName || notif.fromName} is calling you!</div>
                <div style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 }}>{getPlatformName(notif.meetLink)}</div>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-sm" onClick={e => { e.stopPropagation(); markNotificationRead(notif.id); window.open(notif.meetLink, '_blank'); }} style={{ background: '#22c55e', color: 'white', fontWeight: 700, borderRadius: 99, padding: '5px 14px' }}>📹 Join Call</button>
              <button className="btn btn-sm" onClick={e => { e.stopPropagation(); markNotificationRead(notif.id); toast('Call declined'); }} style={{ border: '1.5px solid #CC1016', color: '#CC1016', background: 'transparent', borderRadius: 99, padding: '5px 14px' }}>✕ Decline</button>
            </div>
          </div>
        )}

        {notif.type === 'application_update' && (
          <div style={{ marginTop: 10 }}>
            <div style={{ padding: '12px 16px', background: 'var(--bg)', borderRadius: 10, marginBottom: 10, border: `2px solid ${STATUS_COLORS[notif.status] || 'var(--border)'}` }}>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>
                Application status for <strong>{notif.jobTitle}</strong>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 99, background: STATUS_COLORS[notif.status] + '22', border: `1.5px solid ${STATUS_COLORS[notif.status]}`, color: STATUS_COLORS[notif.status], fontWeight: 700, fontSize: 14 }}>
                {STATUS_ICONS[notif.status]} {notif.status?.toUpperCase()}
              </div>
              {notif.status === 'offer' && <div style={{ marginTop: 8, fontSize: 13, color: '#057642', fontWeight: 600 }}>🎉 Congratulations! You received an offer!</div>}
              {notif.status === 'interview' && <div style={{ marginTop: 8, fontSize: 13, color: '#7C3AED', fontWeight: 600 }}>🎯 Great news! You have been selected for an interview!</div>}
              {notif.status === 'rejected' && <div style={{ marginTop: 8, fontSize: 13, color: '#CC1016' }}>Keep applying! Every rejection is a step closer to the right opportunity.</div>}
            </div>
          </div>
        )}

        {notif.type === 'admin_warning' && (
          <div style={{ marginTop: 10 }}>
            <div style={{ padding: '12px 16px', background: '#FFF3CD', borderRadius: 10, border: '1.5px solid #E7A33E' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#856404', marginBottom: 4 }}>⚠️ Official Account Warning</div>
              <div style={{ fontSize: 13, color: '#856404', lineHeight: 1.5 }}>{notif.reason}</div>
              <div style={{ fontSize: 12, color: '#856404', marginTop: 8, opacity: 0.8 }}>Continued violations may result in account suspension.</div>
            </div>
          </div>
        )}

        {notif.type === 'suspicious_login' && (
          <div style={{ marginTop: 10 }}>
            <div style={{ padding: '12px 16px', background: '#FEF2F2', borderRadius: 10, border: '1.5px solid #CC1016' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#CC1016', marginBottom: 4 }}>🔐 New Device Login Detected</div>
              <div style={{ fontSize: 13, color: '#991B1B', lineHeight: 1.5 }}>
                Sign-in from <strong>{notif.browser}</strong> on <strong>{notif.os}</strong>
              </div>
              <div style={{ fontSize: 12, color: '#991B1B', marginTop: 8 }}>If this wasn't you, change your password immediately.</div>
              <div style={{ marginTop: 10 }}>
                <Link to="/settings" onClick={e => e.stopPropagation()} style={{ background: '#CC1016', color: 'white', padding: '5px 14px', borderRadius: 99, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                  🔐 Change Password
                </Link>
              </div>
            </div>
          </div>
        )}

        {notif.type === 'post_like' && (
          <div className="text-xs text-muted" style={{ marginTop: 4 }}>reacted to your post</div>
        )}

        {notif.type === 'post_comment' && (
          <div className="text-xs text-muted" style={{ marginTop: 4 }}>commented on your post</div>
        )}

        {notif.type === 'follow' && fromUser && (
          <div style={{ marginTop: 8 }}>
            <Link to={`/profile/${notif.fromUid}`} className="btn btn-outline btn-sm" onClick={e => e.stopPropagation()}>
              View Profile →
            </Link>
          </div>
        )}
      </div>

      {!notif.read && <div className="notif-dot" />}
    </div>
  );
}

export default function NotificationsPage() {
  const { currentUser, refreshProfile } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getNotifications(currentUser.uid, (n) => {
      setNotifications(n);
      setLoading(false);
    });
    return unsub;
  }, [currentUser]);

  const handleMarkAll = async () => {
    await markAllNotificationsRead(currentUser.uid);
    toast.success('All marked as read');
  };

  const handleAction = () => refreshProfile();

  const filtered = filter === 'all'
    ? notifications
    : filter === 'unread'
      ? notifications.filter(n => !n.read)
      : notifications.filter(n => n.type === filter);

  return (
    <div className="app-layout">
      <div className="page-container no-sidebar" style={{ maxWidth: 700 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border-light)' }}>
            <h2 style={{ fontWeight: 700, fontSize: 20 }}>Notifications</h2>
            {notifications.some(n => !n.read) && (
              <button className="btn btn-ghost btn-sm" onClick={handleMarkAll}>Mark all as read</button>
            )}
          </div>

          <div style={{ display: 'flex', gap: 4, padding: '8px 16px', borderBottom: '1px solid var(--border-light)', overflowX: 'auto' }}>
            {[
              { key: 'all', label: 'All' },
              { key: 'unread', label: 'Unread' },
              { key: 'connection_request', label: '🤝 Requests' },
              { key: 'incoming_call', label: '📹 Calls' },
              { key: 'post_like', label: '👍 Likes' },
              { key: 'post_comment', label: '💬 Comments' },
              { key: 'application_update', label: '💼 Applications' },
              { key: 'admin_warning', label: '⚠️ Warnings' },
              { key: 'suspicious_login', label: '🔐 Security' },
            ].map(f => (
              <button
                key={f.key}
                className={`btn btn-sm ${filter === f.key ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setFilter(f.key)}
                style={{ whiteSpace: 'nowrap' }}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
              <span className="spinner spinner-lg" />
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🔔</div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
                {filter === 'all' ? 'No notifications yet' : `No ${filter} notifications`}
              </div>
              <div className="text-sm">When someone connects with you or likes your posts, you'll see it here.</div>
            </div>
          ) : (
            <div>
              {filtered.map(notif => (
                <NotifItem key={notif.id} notif={notif} currentUser={currentUser} onAction={handleAction} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}