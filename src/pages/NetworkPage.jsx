import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getSuggestedUsers, getUserProfile,
  sendConnectionRequest, acceptConnectionRequest,
  declineConnectionRequest, removeConnection
} from '../firebase/services';
import Avatar from '../components/shared/Avatar';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import './NetworkPage.css';

function UserCard({ user, currentUser, myProfile, onRefresh }) {
  const connections = myProfile?.connections || [];
  const sentRequests = myProfile?.sentRequests || [];
  const connectionRequests = myProfile?.connectionRequests || [];
  const isConnected = connections.includes(user.id);
  const pendingSent = sentRequests.includes(user.id);
  const pendingReceived = connectionRequests.includes(user.id);

  const handleConnect = async () => {
    await sendConnectionRequest(currentUser.uid, user.id);
    toast.success('Request sent!');
    onRefresh();
  };
  const handleAccept = async () => {
    await acceptConnectionRequest(currentUser.uid, user.id);
    toast.success('Connected!');
    onRefresh();
  };
  const handleDecline = async () => {
    await declineConnectionRequest(currentUser.uid, user.id);
    toast.success('Request declined');
    onRefresh();
  };
  const handleRemove = async () => {
    if (!window.confirm('Remove connection?')) return;
    await removeConnection(currentUser.uid, user.id);
    toast.success('Connection removed');
    onRefresh();
  };

  return (
    <div className="card user-card">
      <div className="user-card-banner" />
      <div className="user-card-body">
        <Link to={`/profile/${user.id}`}>
          <Avatar user={user} size="lg" className="user-card-avatar" />
        </Link>
        <Link to={`/profile/${user.id}`} className="user-card-name">{user.displayName}</Link>
        <div className="text-xs text-secondary" style={{ textAlign: 'center', padding: '0 8px' }}>{user.headline || 'Member'}</div>
        <div className="text-xs text-muted">{user.connections?.length || 0} connections</div>

        {isConnected ? (
          <button className="btn btn-outline btn-sm w-full" onClick={handleRemove}>✓ Connected</button>
        ) : pendingSent ? (
          <button className="btn btn-outline btn-sm w-full" disabled>Pending...</button>
        ) : pendingReceived ? (
          <div style={{ display: 'flex', gap: 6, width: '100%' }}>
            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={handleAccept}>Accept</button>
            <button className="btn btn-outline btn-sm" onClick={handleDecline}>Decline</button>
          </div>
        ) : (
          <button className="btn btn-outline btn-sm w-full" onClick={handleConnect}>+ Connect</button>
        )}
      </div>
    </div>
  );
}

export default function NetworkPage() {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const [suggested, setSuggested] = useState([]);
  const [requests, setRequests] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('requests');

  const load = async () => {
    setLoading(true);

    const sugg = await getSuggestedUsers(currentUser.uid, userProfile?.connections || []);
    setSuggested(sugg);

    const reqProfiles = await Promise.all(
      (userProfile?.connectionRequests || []).map(uid => getUserProfile(uid))
    );
    setRequests(reqProfiles.filter(Boolean));

    const connProfiles = await Promise.all(
      (userProfile?.connections || []).slice(0, 20).map(uid => getUserProfile(uid))
    );
    setConnections(connProfiles.filter(Boolean));
    setLoading(false);
  };

  const handleRefresh = () => { refreshProfile(); load(); };

  useEffect(() => {
    if (currentUser) load();
  }, [currentUser, userProfile?.connections?.length, userProfile?.connectionRequests?.length]);

  return (
    <div className="app-layout">
      <div className="page-container no-sidebar" style={{ maxWidth: 900 }}>
        <div className="network-tabs">
          {[
            { key: 'requests', label: `Invitations${requests.length ? ` (${requests.length})` : ''}` },
            { key: 'grow', label: `Grow Network` },
            { key: 'connections', label: `My Connections (${connections.length})` },
          ].map(t => (
            <button key={t.key} className={`network-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <span className="spinner spinner-lg" />
          </div>
        ) : (
          <>
            {tab === 'requests' && (
              <>
                <h2 style={{ fontWeight: 700, marginBottom: 16 }}>
                  Pending Invitations {requests.length > 0 && `(${requests.length})`}
                </h2>
                {requests.length === 0 ? (
                  <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
                    <div>No pending invitations</div>
                  </div>
                ) : (
                  <div className="requests-list">
                    {requests.map(user => (
                      <div key={user.id} className="card request-card">
                        <Link to={`/profile/${user.id}`} style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, textDecoration: 'none', color: 'inherit' }}>
                          <Avatar user={user} size="lg" />
                          <div>
                            <div className="font-semibold">{user.displayName}</div>
                            <div className="text-sm text-secondary">{user.headline || 'Member'}</div>
                            <div className="text-xs text-muted">{user.connections?.length || 0} connections</div>
                          </div>
                        </Link>
                        <div className="flex gap-2">
                          <button className="btn btn-primary btn-sm" onClick={async () => {
                            await acceptConnectionRequest(currentUser.uid, user.id);
                            toast.success('Connected!');
                            handleRefresh();
                          }}>Accept</button>
                          <button className="btn btn-outline btn-sm" onClick={async () => {
                            await declineConnectionRequest(currentUser.uid, user.id);
                            toast.success('Declined');
                            handleRefresh();
                          }}>Decline</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {tab === 'grow' && (
              <>
                <h2 style={{ fontWeight: 700, marginBottom: 16 }}>People you may know</h2>
                {suggested.length === 0 ? (
                  <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
                    <div>No suggestions at the moment. Check back later!</div>
                  </div>
                ) : (
                  <div className="user-grid">
                    {suggested.map(user => (
                      <UserCard key={user.id} user={user} currentUser={currentUser} myProfile={userProfile} onRefresh={handleRefresh} />
                    ))}
                  </div>
                )}
              </>
            )}

            {tab === 'connections' && (
              <>
                <h2 style={{ fontWeight: 700, marginBottom: 16 }}>My Connections</h2>
                {connections.length === 0 ? (
                  <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>🤝</div>
                    <div>No connections yet. Grow your network!</div>
                  </div>
                ) : (
                  <div className="user-grid">
                    {connections.map(user => (
                      <UserCard key={user.id} user={user} currentUser={currentUser} myProfile={userProfile} onRefresh={handleRefresh} />
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}