import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserApplications } from '../firebase/services';
import { formatDistanceToNow } from 'date-fns';

const STAGES = ['applied', 'screening', 'interview', 'offer', 'rejected'];
const STAGE_COLORS = {
  applied: '#0A66C2',
  screening: '#E7A33E',
  interview: '#7C3AED',
  offer: '#057642',
  rejected: '#CC1016',
};

export default function JobTrackerPage() {
  const { currentUser } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getUserApplications(currentUser.uid, (apps) => {
      setApplications(apps);
      setLoading(false);
    });
    return unsub;
  }, [currentUser]);

  const byStage = STAGES.reduce((acc, s) => ({ ...acc, [s]: applications.filter(a => a.status === s) }), {});

  const updateStatus = async (appId, newStatus) => {
    const { updateDoc, doc } = await import('firebase/firestore');
    const { db } = await import('../firebase/config');
    await updateDoc(doc(db, 'jobApplications', appId), { status: newStatus });
  };

  return (
    <div className="app-layout">
      <div className="page-container no-sidebar" style={{ maxWidth: 1100 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 style={{ fontWeight: 800, fontSize: 24 }}>📋 Job Application Tracker</h1>
          <span className="badge badge-primary">{applications.length} total</span>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><span className="spinner spinner-lg" /></div>
        ) : applications.length === 0 ? (
          <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
            <div className="font-semibold" style={{ fontSize: 18 }}>No applications yet</div>
            <div className="text-sm" style={{ marginTop: 8 }}>Apply to jobs and they'll appear here automatically!</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, overflowX: 'auto', minWidth: 800 }}>
            {STAGES.map(stage => (
              <div key={stage}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, padding: '8px 12px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: STAGE_COLORS[stage], flexShrink: 0 }} />
                  <span className="font-semibold text-sm" style={{ textTransform: 'capitalize', flex: 1 }}>{stage}</span>
                  <span className="badge badge-primary" style={{ fontSize: 10 }}>{byStage[stage].length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {byStage[stage].map(app => (
                    <div key={app.id} className="card" style={{ padding: 12 }}>
                      <div className="font-semibold text-sm">{app.jobTitle || 'Job Application'}</div>
                      <div className="text-xs text-secondary" style={{ marginTop: 2 }}>{app.company || 'Company'}</div>
                      <div className="text-xs text-muted" style={{ marginTop: 4 }}>
                        {app.appliedAt?.toDate ? formatDistanceToNow(app.appliedAt.toDate(), { addSuffix: true }) : 'Recently'}
                      </div>
                      <div style={{ marginTop: 8 }}>
                        <select
                          className="input"
                          style={{ fontSize: 11, padding: '3px 6px' }}
                          value={app.status}
                          onChange={e => updateStatus(app.id, e.target.value)}
                        >
                          {STAGES.map(s => <option key={s} value={s} style={{ textTransform: 'capitalize' }}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}