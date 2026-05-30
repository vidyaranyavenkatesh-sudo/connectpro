import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProfileViewers, getUserPosts } from '../firebase/services';
import { db } from '../firebase/config';
import { collection, query, where, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import Avatar from '../components/shared/Avatar';
import { formatDistanceToNow, format, subDays, subMonths, subYears, isAfter } from 'date-fns';

const DATE_FILTERS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
  { label: '1 year', days: 365 },
  { label: 'Lifetime', days: null },
];

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div className="card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 52, height: 52, borderRadius: 12, background: color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 800, color: color || 'var(--text-primary)', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}

function SimpleBarChart({ data, color }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 80, padding: '0 4px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div
            style={{
              width: '100%',
              height: Math.max((d.value / max) * 64, d.value > 0 ? 4 : 0),
              background: color || 'var(--primary)',
              borderRadius: '4px 4px 0 0',
              transition: 'height 0.3s ease',
              opacity: 0.85,
              minHeight: d.value > 0 ? 4 : 0,
            }}
            title={`${d.label}: ${d.value}`}
          />
          <div style={{ fontSize: 9, color: 'var(--text-muted)', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{d.label}</div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { currentUser, userProfile } = useAuth();
  const [filter, setFilter] = useState(DATE_FILTERS[2]); // default 90 days
  const [viewers, setViewers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!currentUser) return;
    loadData();
  }, [currentUser, filter]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load profile views
      const viewsRef = collection(db, 'profileViews');
      const viewsQ = query(viewsRef, where('profileUid', '==', currentUser.uid), orderBy('viewedAt', 'desc'));
      const viewsSnap = await getDocs(viewsQ);
      let allViewers = viewsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Filter by date
      if (filter.days) {
        const cutoff = subDays(new Date(), filter.days);
        allViewers = allViewers.filter(v => {
          const date = v.viewedAt?.toDate ? v.viewedAt.toDate() : new Date(v.viewedAt);
          return isAfter(date, cutoff);
        });
      }
      setViewers(allViewers);

      // Load posts
      const postsRef = collection(db, 'posts');
      const postsQ = query(postsRef, where('authorId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
      const postsSnap = await getDocs(postsQ);
      let allPosts = postsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      if (filter.days) {
        const cutoff = subDays(new Date(), filter.days);
        allPosts = allPosts.filter(p => {
          const date = p.createdAt?.toDate ? p.createdAt.toDate() : new Date(p.createdAt);
          return isAfter(date, cutoff);
        });
      }
      setPosts(allPosts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Build chart data — views per day for last N days
  const buildChartData = () => {
    const days = filter.days || 90;
    const actualDays = Math.min(days, 30); // show max 30 bars
    const data = [];
    for (let i = actualDays - 1; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dateStr = format(date, 'MMM d');
      const count = viewers.filter(v => {
        const vDate = v.viewedAt?.toDate ? v.viewedAt.toDate() : new Date(v.viewedAt);
        return format(vDate, 'MMM d yyyy') === format(date, 'MMM d yyyy');
      }).length;
      data.push({ label: i % 5 === 0 ? dateStr : '', value: count });
    }
    return data;
  };

  // Top posts by engagement
  const topPosts = [...posts].sort((a, b) => {
    const aEng = (Object.values(a.reactions || {}).flat().length || 0) + (a.comments?.length || 0);
    const bEng = (Object.values(b.reactions || {}).flat().length || 0) + (b.comments?.length || 0);
    return bEng - aEng;
  }).slice(0, 5);

  // Unique viewers
  const uniqueViewers = [...new Map(viewers.map(v => [v.viewerUid, v])).values()];

  // Total engagement on posts
  const totalLikes = posts.reduce((acc, p) => acc + (Object.values(p.reactions || {}).flat().length || 0), 0);
  const totalComments = posts.reduce((acc, p) => acc + (p.comments?.length || 0), 0);

  const chartData = buildChartData();

  return (
    <div className="app-layout">
      <div className="page-container no-sidebar" style={{ maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h1 style={{ fontWeight: 800, fontSize: 24 }}>📊 Analytics</h1>
            <p className="text-sm text-secondary" style={{ marginTop: 4 }}>Track your profile and content performance</p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {DATE_FILTERS.map(f => (
              <button
                key={f.label}
                className={`btn btn-sm ${filter.label === f.label ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFilter(f)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid var(--border-light)', paddingBottom: 8 }}>
          {[
            { key: 'overview', label: '📈 Overview' },
            { key: 'viewers', label: '👁 Profile Viewers' },
            { key: 'posts', label: '📝 Post Performance' },
          ].map(tab => (
            <button
              key={tab.key}
              className={`btn btn-sm ${activeTab === tab.key ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <span className="spinner spinner-lg" />
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Stat cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                  <StatCard icon="👁" label="Profile Views" value={viewers.length} sub={`in the last ${filter.label}`} color="#0A66C2" />
                  <StatCard icon="👤" label="Unique Visitors" value={uniqueViewers.length} sub="distinct people" color="#7C3AED" />
                  <StatCard icon="👥" label="Connections" value={userProfile?.connections?.length || 0} sub="total connections" color="#057642" />
                  <StatCard icon="📝" label="Posts" value={posts.length} sub={`in the last ${filter.label}`} color="#E7A33E" />
                  <StatCard icon="👍" label="Reactions" value={totalLikes} sub="on your posts" color="#E11D48" />
                  <StatCard icon="💬" label="Comments" value={totalComments} sub="on your posts" color="#EA580C" />
                </div>

                {/* Views chart */}
                <div className="card" style={{ padding: 20 }}>
                  <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Profile Views Over Time</h3>
                  <p className="text-xs text-muted" style={{ marginBottom: 16 }}>
                    {filter.days ? `Last ${Math.min(filter.days, 30)} days shown` : 'Last 30 days shown'}
                  </p>
                  {viewers.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 14 }}>
                      No profile views in this period
                    </div>
                  ) : (
                    <SimpleBarChart data={chartData} color="#0A66C2" />
                  )}
                </div>

                {/* Profile completeness */}
                <div className="card" style={{ padding: 20 }}>
                  <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Profile Strength</h3>
                  {[
                    { label: 'Profile photo', done: !!userProfile?.photoURL, impact: 'High' },
                    { label: 'Headline', done: !!userProfile?.headline, impact: 'High' },
                    { label: 'About section', done: !!userProfile?.about, impact: 'High' },
                    { label: 'Experience', done: (userProfile?.experience?.length || 0) > 0, impact: 'Medium' },
                    { label: 'Education', done: (userProfile?.education?.length || 0) > 0, impact: 'Medium' },
                    { label: 'Skills', done: (userProfile?.skills?.length || 0) > 0, impact: 'Medium' },
                    { label: 'Location', done: !!userProfile?.location, impact: 'Low' },
                    { label: 'Website', done: !!userProfile?.website, impact: 'Low' },
                  ].map(item => (
                    <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                      <span style={{ fontSize: 16, color: item.done ? '#057642' : 'var(--border)' }}>{item.done ? '✅' : '○'}</span>
                      <span className="text-sm" style={{ flex: 1, color: item.done ? 'var(--text-primary)' : 'var(--text-muted)' }}>{item.label}</span>
                      <span className="badge" style={{ fontSize: 10, background: item.impact === 'High' ? '#FEE2E2' : item.impact === 'Medium' ? '#FEF9C3' : '#F0FDF4', color: item.impact === 'High' ? '#CC1016' : item.impact === 'Medium' ? '#CA8A04' : '#057642' }}>
                        {item.impact}
                      </span>
                    </div>
                  ))}
                  <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--primary-light)', borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="text-sm font-semibold">Overall Score</span>
                      <span className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>
                        {Math.round(([!!userProfile?.photoURL, !!userProfile?.headline, !!userProfile?.about, (userProfile?.experience?.length || 0) > 0, (userProfile?.education?.length || 0) > 0, (userProfile?.skills?.length || 0) > 0, !!userProfile?.location, !!userProfile?.website].filter(Boolean).length / 8) * 100)}%
                      </span>
                    </div>
                    <div style={{ height: 8, background: 'var(--border)', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: 'var(--primary)', borderRadius: 99, width: `${Math.round(([!!userProfile?.photoURL, !!userProfile?.headline, !!userProfile?.about, (userProfile?.experience?.length || 0) > 0, (userProfile?.education?.length || 0) > 0, (userProfile?.skills?.length || 0) > 0, !!userProfile?.location, !!userProfile?.website].filter(Boolean).length / 8) * 100)}%`, transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'viewers' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  <StatCard icon="👁" label="Total Views" value={viewers.length} color="#0A66C2" />
                  <StatCard icon="👤" label="Unique Visitors" value={uniqueViewers.length} color="#7C3AED" />
                </div>
                <div className="card">
                  <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-light)', fontWeight: 700, fontSize: 16 }}>
                    Who viewed your profile
                  </div>
                  {uniqueViewers.length === 0 ? (
                    <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                      <div style={{ fontSize: 40, marginBottom: 12 }}>👁</div>
                      <div className="font-semibold">No profile views yet</div>
                      <div className="text-sm" style={{ marginTop: 8 }}>Share your profile to get more visibility!</div>
                    </div>
                  ) : (
                    uniqueViewers.map(viewer => {
                      const viewDate = viewer.viewedAt?.toDate ? viewer.viewedAt.toDate() : new Date(viewer.viewedAt);
                      return (
                        <div key={viewer.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 20px', borderBottom: '1px solid var(--border-light)' }}>
                          <Avatar user={{ photoURL: viewer.viewerPhoto, displayName: viewer.viewerName }} size="md" />
                          <div style={{ flex: 1 }}>
                            <div className="font-semibold text-sm">{viewer.viewerName || 'Anonymous'}</div>
                            <div className="text-xs text-muted">{viewer.viewerHeadline || 'ConnectPro Member'}</div>
                          </div>
                          <div className="text-xs text-muted">
                            {formatDistanceToNow(viewDate, { addSuffix: true })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeTab === 'posts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <StatCard icon="📝" label="Posts" value={posts.length} color="#0A66C2" />
                  <StatCard icon="👍" label="Reactions" value={totalLikes} color="#E11D48" />
                  <StatCard icon="💬" label="Comments" value={totalComments} color="#057642" />
                </div>
                <div className="card">
                  <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-light)', fontWeight: 700, fontSize: 16 }}>
                    Top performing posts
                  </div>
                  {topPosts.length === 0 ? (
                    <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                      <div style={{ fontSize: 40, marginBottom: 12 }}>📝</div>
                      <div className="font-semibold">No posts in this period</div>
                      <div className="text-sm" style={{ marginTop: 8 }}>Start posting to see your analytics!</div>
                    </div>
                  ) : (
                    topPosts.map((post, i) => {
                      const reactions = Object.values(post.reactions || {}).flat().length || 0;
                      const comments = post.comments?.length || 0;
                      const engagement = reactions + comments;
                      const postDate = post.createdAt?.toDate ? post.createdAt.toDate() : new Date(post.createdAt);
                      return (
                        <div key={post.id} style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                          <div style={{ width: 28, height: 28, borderRadius: '50%', background: i === 0 ? '#FFF8E1' : 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: i === 0 ? '#F57F17' : 'var(--text-muted)', flexShrink: 0 }}>
                            #{i + 1}
                          </div>
                          <div style={{ flex: 1 }}>
                            <p className="text-sm" style={{ lineHeight: 1.5, marginBottom: 8, color: 'var(--text-primary)' }}>
                              {post.text?.substring(0, 120)}{post.text?.length > 120 ? '...' : ''}
                            </p>
                            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                              <span className="text-xs text-secondary">👍 {reactions} reactions</span>
                              <span className="text-xs text-secondary">💬 {comments} comments</span>
                              <span className="text-xs text-secondary">⚡ {engagement} total engagement</span>
                              <span className="text-xs text-muted">{formatDistanceToNow(postDate, { addSuffix: true })}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {posts.length > 0 && (
                  <div className="card" style={{ padding: 20 }}>
                    <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>Engagement Breakdown</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {[
                        { label: 'Avg reactions per post', value: posts.length ? (totalLikes / posts.length).toFixed(1) : 0, icon: '👍' },
                        { label: 'Avg comments per post', value: posts.length ? (totalComments / posts.length).toFixed(1) : 0, icon: '💬' },
                        { label: 'Most active post', value: topPosts[0] ? `${(Object.values(topPosts[0].reactions || {}).flat().length || 0) + (topPosts[0].comments?.length || 0)} engagements` : 'N/A', icon: '🏆' },
                      ].map(item => (
                        <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg)', borderRadius: 8 }}>
                          <span className="text-sm">{item.icon} {item.label}</span>
                          <strong style={{ color: 'var(--primary)' }}>{item.value}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}