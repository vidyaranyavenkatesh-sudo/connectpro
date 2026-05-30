import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getUserProfile, updateUserProfile, getUserPosts,
  sendConnectionRequest, acceptConnectionRequest, declineConnectionRequest,
  removeConnection, followUser, unfollowUser,
  blockUser, unblockUser, reportUser, recordProfileView
} from '../firebase/services';
import { uploadImage } from '../utils/cloudinary';
import Avatar from '../components/shared/Avatar';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import ProfileQR from '../components/shared/ProfileQR';
import './ProfilePage.css';

function ProfileStrength({ profile }) {
  const checks = [
    { label: 'Photo', done: !!profile.photoURL },
    { label: 'Headline', done: !!profile.headline },
    { label: 'About', done: !!profile.about },
    { label: 'Experience', done: profile.experience?.length > 0 },
    { label: 'Education', done: profile.education?.length > 0 },
    { label: 'Skills', done: profile.skills?.length > 0 },
    { label: 'Location', done: !!profile.location },
  ];
  const score = checks.filter(c => c.done).length;
  const pct = Math.round((score / checks.length) * 100);
  const label = pct < 30 ? 'Beginner' : pct < 60 ? 'Intermediate' : pct < 90 ? 'Advanced' : 'All-Star';
  const color = pct < 30 ? '#CC1016' : pct < 60 ? '#E7A33E' : pct < 90 ? '#0A66C2' : '#057642';
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>Profile Strength</span>
        <span style={{ fontSize: 13, fontWeight: 700, color }}>{label}</span>
      </div>
      <div style={{ height: 6, background: 'var(--border)', borderRadius: 99, overflow: 'hidden', marginBottom: 12 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 1s ease' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {checks.map(c => (
          <div key={c.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
            <span style={{ color: c.done ? '#057642' : 'var(--text-muted)' }}>{c.done ? '✓' : '○'}</span>
            <span style={{ color: c.done ? 'var(--text-primary)' : 'var(--text-muted)' }}>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { uid } = useParams();
  const { currentUser, userProfile: myProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const isMe = currentUser?.uid === uid;

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('posts');
  const [savingEdit, setSavingEdit] = useState(false);

  const isConnected = myProfile?.connections?.includes(uid);
  const hasSentRequest = myProfile?.sentRequests?.includes(uid);
  const hasReceivedRequest = myProfile?.connectionRequests?.includes(uid);
  const isFollowing = myProfile?.following?.includes(uid);
  const isBlocked = myProfile?.blockedUsers?.includes(uid);

  useEffect(() => {
    if (!uid) return;
    setLoading(true);
    getUserProfile(uid).then(p => {
      setProfile(p);
      setEditForm({
        displayName: p?.displayName || '',
        headline: p?.headline || '',
        about: p?.about || '',
        location: p?.location || '',
        website: p?.website || '',
      });
      setLoading(false);
    });
    const unsub = getUserPosts(uid, setPosts);
    if (!isMe && currentUser) {
      recordProfileView(uid, currentUser.uid, myProfile?.displayName, myProfile?.photoURL);
    }
    return () => unsub?.();
  }, [uid]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadToCloudinary(file);
      await updateUserProfile(currentUser.uid, { photoURL: url });
      setProfile(p => ({ ...p, photoURL: url }));
      refreshProfile();
      toast.success('Photo updated!');
    } catch { toast.error('Upload failed'); }
    finally { setUploadingPhoto(false); }
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const url = await uploadToCloudinary(file);
      await updateUserProfile(currentUser.uid, { bannerURL: url });
      setProfile(p => ({ ...p, bannerURL: url }));
      refreshProfile();
      toast.success('Banner updated!');
    } catch { toast.error('Upload failed'); }
    finally { setUploadingBanner(false); }
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    try {
      await updateUserProfile(currentUser.uid, editForm);
      setProfile(p => ({ ...p, ...editForm }));
      refreshProfile();
      setEditing(false);
      toast.success('Profile updated!');
    } catch { toast.error('Failed to update'); }
    finally { setSavingEdit(false); }
  };

  const handleConnect = async () => {
    try {
      await sendConnectionRequest(currentUser.uid, uid, myProfile?.displayName, myProfile?.photoURL);
      refreshProfile();
      toast.success('Connection request sent!');
    } catch { toast.error('Failed to send request'); }
  };

  const handleWithdraw = async () => {
    try {
      await declineConnectionRequest(uid, currentUser.uid);
      refreshProfile();
      toast.success('Request withdrawn');
    } catch { toast.error('Failed'); }
  };

  const handleRemove = async () => {
    if (!window.confirm('Remove this connection?')) return;
    try {
      await removeConnection(currentUser.uid, uid);
      refreshProfile();
      toast.success('Connection removed');
    } catch { toast.error('Failed'); }
  };

  const handleFollow = async () => {
    try {
      if (isFollowing) {
        await unfollowUser(currentUser.uid, uid);
        toast.success('Unfollowed');
      } else {
        await followUser(currentUser.uid, uid);
        toast.success('Following!');
      }
      refreshProfile();
    } catch { toast.error('Failed'); }
  };

  const handleBlock = async () => {
    try {
      if (isBlocked) {
        await unblockUser(currentUser.uid, uid);
        toast.success('User unblocked');
      } else {
        if (!window.confirm('Block this user? They will not be able to see your profile or message you.')) return;
        await blockUser(currentUser.uid, uid);
        toast.success('User blocked');
      }
      refreshProfile();
      setMenuOpen(false);
    } catch { toast.error('Failed'); }
  };

  const handleReport = async () => {
    if (!reportReason) { toast.error('Select a reason'); return; }
    try {
      await reportUser(uid, currentUser.uid, reportReason);
      toast.success('Report submitted. We will review it.');
      setShowReportModal(false);
      setMenuOpen(false);
    } catch { toast.error('Failed to report'); }
  };

  const handleShareProfile = () => {
    const url = `${window.location.origin}/profile/${uid}`;
    navigator.clipboard.writeText(url);
    toast.success('Profile link copied!');
  };

  const handleResumeExport = async () => {
    try {
      const { exportResumePDF } = await import('../utils/resumeExport');
      exportResumePDF(profile, posts);
    } catch { toast.error('Failed to export'); }
  };

  if (loading) return (
    <div className="page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <span className="spinner spinner-lg" />
    </div>
  );

  if (!profile) return (
    <div className="page" style={{ textAlign: 'center', padding: 80 }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>😕</div>
      <h2>User not found</h2>
    </div>
  );

  return (
    <div className="page profile-page">
      <div className="container">
        <div className="profile-layout">
          <div className="profile-main">
            <div className="card profile-card" style={{ overflow: 'hidden', marginBottom: 16 }}>
              <div style={{ position: 'relative' }}>
                <div style={{ height: 200, background: profile.bannerURL ? `url(${profile.bannerURL}) center/cover` : 'linear-gradient(135deg,#0A66C2,#004182)', position: 'relative' }}>
                  {isMe && (
                    <label style={{ position: 'absolute', bottom: 12, right: 12, background: 'rgba(0,0,0,0.6)', color: 'white', padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                      {uploadingBanner ? '⏳ Uploading...' : '📷 Change Banner'}
                      <input type="file" accept="image/*" onChange={handleBannerUpload} style={{ display: 'none' }} />
                    </label>
                  )}
                </div>
                <div style={{ padding: '0 24px 24px', position: 'relative' }}>
                  <div style={{ position: 'relative', display: 'inline-block', marginTop: -44 }}>
                    <Avatar src={profile.photoURL} name={profile.displayName} size={88} style={{ border: '4px solid var(--surface)' }} />
                    {isMe && (
                      <label style={{ position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px solid white' }}>
                        {uploadingPhoto ? '⏳' : '📷'}
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
                      </label>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 12, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <h1 style={{ fontSize: 22, fontWeight: 800 }}>{profile.displayName}</h1>
                        {profile.openToWork && (
                          <span style={{ padding: '3px 10px', borderRadius: 99, background: '#E6F4EA', color: '#057642', fontSize: 12, fontWeight: 700 }}>🟢 Open to Work</span>
                        )}
                        {profile.badges?.map(badge => (
                          <span key={badge} style={{ padding: '3px 10px', borderRadius: 99, background: '#FFF8E1', color: '#b45309', fontSize: 12, fontWeight: 700 }}>🏆 {badge}</span>
                        ))}
                      </div>
                      {profile.headline && <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{profile.headline}</p>}
                      {profile.location && <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>📍 {profile.location}</p>}
                      {profile.website && (
                        <a href={profile.website} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontSize: 13, marginTop: 4, display: 'block' }}>🔗 {profile.website}</a>
                      )}
                      <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 13, color: 'var(--text-muted)' }}>
                        <span><strong style={{ color: 'var(--text-primary)' }}>{profile.connections?.length || 0}</strong> connections</span>
                        <span><strong style={{ color: 'var(--text-primary)' }}>{profile.followers?.length || 0}</strong> followers</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {isMe ? (
                        <>
                          <button className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>✏️ Edit Profile</button>
                          <button className="btn btn-ghost btn-sm" onClick={handleShareProfile}>🔗 Share</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => setShowQR(true)}>📱 QR</button>
                          <button className="btn btn-ghost btn-sm" onClick={handleResumeExport}>📄 Resume</button>
                        </>
                      ) : (
                        <>
                          {isConnected ? (
                            <button className="btn btn-outline btn-sm" onClick={handleRemove}>✓ Connected</button>
                          ) : hasSentRequest ? (
                            <button className="btn btn-outline btn-sm" onClick={handleWithdraw}>⏳ Pending</button>
                          ) : hasReceivedRequest ? (
                            <button className="btn btn-primary btn-sm" onClick={() => acceptConnectionRequest(currentUser.uid, uid).then(() => { refreshProfile(); toast.success('Connected!'); })}>Accept Request</button>
                          ) : (
                            <button className="btn btn-primary btn-sm" onClick={handleConnect}>+ Connect</button>
                          )}
                          <button className="btn btn-outline btn-sm" onClick={handleFollow}>
                            {isFollowing ? '✓ Following' : '+ Follow'}
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/messaging?uid=${uid}`)}>💬 Message</button>
                          <div style={{ position: 'relative' }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => setMenuOpen(!menuOpen)}>⋯</button>
                            {menuOpen && (
                              <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', right: 0, zIndex: 10 }}>
                                <button className="dropdown-item" onClick={handleShareProfile}>🔗 Share Profile</button>
                                <button className="dropdown-item" onClick={() => setShowQR(true)}>📱 QR Code</button>
                                <button className="dropdown-item" onClick={handleBlock}>{isBlocked ? '✅ Unblock' : '🚫 Block'}</button>
                                <button className="dropdown-item" style={{ color: 'var(--danger)' }} onClick={() => { setShowReportModal(true); setMenuOpen(false); }}>⚠️ Report</button>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {editing && (
              <div className="modal-overlay" onClick={() => setEditing(false)}>
                <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
                  <div className="modal-header">
                    <h3>Edit Profile</h3>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>✕</button>
                  </div>
                  <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="field"><label>Full Name</label><input className="input" value={editForm.displayName} onChange={e => setEditForm(f => ({ ...f, displayName: e.target.value }))} /></div>
                    <div className="field"><label>Headline</label><input className="input" placeholder="e.g. Software Engineer" value={editForm.headline} onChange={e => setEditForm(f => ({ ...f, headline: e.target.value }))} /></div>
                    <div className="field"><label>About</label><textarea className="input textarea" rows={4} value={editForm.about} onChange={e => setEditForm(f => ({ ...f, about: e.target.value }))} /></div>
                    <div className="field"><label>Location</label><input className="input" placeholder="City, Country" value={editForm.location} onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))} /></div>
                    <div className="field"><label>Website</label><input className="input" placeholder="https://yoursite.com" value={editForm.website} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))} /></div>
                  </div>
                  <div className="modal-footer">
                    <button className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleSaveEdit} disabled={savingEdit}>{savingEdit ? <span className="spinner" /> : 'Save'}</button>
                  </div>
                </div>
              </div>
            )}

            <div className="card" style={{ padding: '8px 16px', display: 'flex', gap: 8, marginBottom: 16 }}>
              {['posts', 'about', 'experience', 'education', 'skills'].map(t => (
                <button key={t} onClick={() => setActiveTab(t)} className={`btn btn-sm ${activeTab === t ? 'btn-primary' : 'btn-ghost'}`} style={{ textTransform: 'capitalize' }}>{t}</button>
              ))}
            </div>

            {activeTab === 'posts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {posts.length === 0 ? (
                  <div className="card" style={{ padding: 40, textAlign: 'center' }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
                    <div className="font-semibold">No posts yet</div>
                  </div>
                ) : posts.map(post => (
                  <div key={post.id} className="card" style={{ padding: 16 }}>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>
                      {post.createdAt?.toDate ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'Recently'}
                    </div>
                    <p style={{ fontSize: 14, lineHeight: 1.7 }}>{post.text}</p>
                    {post.imageUrl && <img src={post.imageUrl} alt="Post" style={{ width: '100%', borderRadius: 10, marginTop: 10, maxHeight: 300, objectFit: 'cover' }} />}
                    <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
                      <span>👍 {Object.keys(post.reactions || {}).length} reactions</span>
                      <span>💬 {post.comments?.length || 0} comments</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'about' && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 12 }}>About</h3>
                {profile.about ? <p style={{ lineHeight: 1.7, color: 'var(--text-secondary)' }}>{profile.about}</p> : <p className="text-muted">No about section yet.</p>}
              </div>
            )}

            {activeTab === 'experience' && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Experience</h3>
                {profile.experience?.length > 0 ? profile.experience.map((exp, i) => (
                  <div key={i} style={{ paddingBottom: 16, borderBottom: i < profile.experience.length - 1 ? '1px solid var(--border-light)' : 'none', marginBottom: 16 }}>
                    <div style={{ fontWeight: 700 }}>{exp.title}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{exp.company}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2 }}>{exp.startDate} — {exp.current ? 'Present' : exp.endDate}</div>
                    {exp.description && <p style={{ fontSize: 13, marginTop: 8, lineHeight: 1.6, color: 'var(--text-secondary)' }}>{exp.description}</p>}
                  </div>
                )) : <p className="text-muted">No experience added yet.</p>}
              </div>
            )}

            {activeTab === 'education' && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Education</h3>
                {profile.education?.length > 0 ? profile.education.map((edu, i) => (
                  <div key={i} style={{ paddingBottom: 16, borderBottom: i < profile.education.length - 1 ? '1px solid var(--border-light)' : 'none', marginBottom: 16 }}>
                    <div style={{ fontWeight: 700 }}>{edu.school}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{edu.degree}{edu.field ? ` · ${edu.field}` : ''}</div>
                  </div>
                )) : <p className="text-muted">No education added yet.</p>}
              </div>
            )}

            {activeTab === 'skills' && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Skills</h3>
                {profile.skills?.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {profile.skills.map((skill, i) => (
                      <span key={i} style={{ padding: '6px 14px', borderRadius: 99, background: 'var(--primary-light)', color: 'var(--primary)', fontSize: 13, fontWeight: 600 }}>{skill}</span>
                    ))}
                  </div>
                ) : <p className="text-muted">No skills added yet.</p>}
              </div>
            )}
          </div>

          <div className="profile-sidebar">
            {isMe && <ProfileStrength profile={profile} />}
            <div className="card" style={{ padding: 16 }}>
              <h3 style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Profile Stats</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Profile views', value: profile.profileViews?.length || 0 },
                  { label: 'Connections', value: profile.connections?.length || 0 },
                  { label: 'Followers', value: profile.followers?.length || 0 },
                  { label: 'Posts', value: posts.length },
                ].map(s => (
                  <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{s.label}</span>
                    <span style={{ fontWeight: 700 }}>{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showQR && <ProfileQR uid={uid} displayName={profile.displayName} onClose={() => setShowQR(false)} />}

      {showReportModal && (
        <div className="modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Report User</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowReportModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="field">
                <label>Why are you reporting this user?</label>
                <select className="input" value={reportReason} onChange={e => setReportReason(e.target.value)}>
                  <option value="">Select a reason</option>
                  <option value="spam">Spam or fake account</option>
                  <option value="harassment">Harassment or bullying</option>
                  <option value="inappropriate">Inappropriate content</option>
                  <option value="impersonation">Impersonation</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowReportModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleReport} disabled={!reportReason}>Submit Report</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}