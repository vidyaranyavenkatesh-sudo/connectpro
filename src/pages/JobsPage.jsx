import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getJobs, createJob, applyToJob, saveJob, unsaveJob,
  getUserProfile, getJobApplications, updateApplicationStatus
} from '../firebase/services';
import Avatar from '../components/shared/Avatar';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import './JobsPage.css';

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];

const STAGES = ['applied', 'screening', 'interview', 'offer', 'rejected'];
const STAGE_COLORS = {
  applied: '#0A66C2',
  screening: '#E7A33E',
  interview: '#7C3AED',
  offer: '#057642',
  rejected: '#CC1016',
};
const STAGE_ICONS = {
  applied: '📝',
  screening: '🔍',
  interview: '🎯',
  offer: '🎉',
  rejected: '❌',
};

function ApplicantsPanel({ job, currentUser }) {
  const [applications, setApplications] = useState([]);
  const [applicantProfiles, setApplicantProfiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [activeStage, setActiveStage] = useState('all');

  useEffect(() => {
    if (!job?.id) return;
    const unsub = getJobApplications(job.id, async (apps) => {
      setApplications(apps);
      setLoading(false);
      const profiles = {};
      await Promise.all(apps.map(async app => {
        if (!profiles[app.uid]) {
          const profile = await getUserProfile(app.uid);
          if (profile) profiles[app.uid] = profile;
        }
      }));
      setApplicantProfiles(prev => ({ ...prev, ...profiles }));
    });
    return unsub;
  }, [job?.id]);

  const handleStatusChange = async (app, newStatus) => {
    if (app.status === newStatus) return;
    setUpdating(app.id);
    try {
      await updateApplicationStatus(
        app.id,
        newStatus,
        app.uid,
        job.title,
        currentUser.uid
      );
      toast.success(`✅ Status updated to ${newStatus}!`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const filtered = activeStage === 'all'
    ? applications
    : applications.filter(a => a.status === activeStage);

  if (loading) return (
    <div style={{ padding: 20, textAlign: 'center' }}>
      <span className="spinner" />
    </div>
  );

  if (applications.length === 0) return (
    <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
      No applications yet
    </div>
  );

  return (
    <div>
      {/* Stage filter tabs */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        <button
          className={`btn btn-sm ${activeStage === 'all' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveStage('all')}
        >
          All ({applications.length})
        </button>
        {STAGES.map(stage => {
          const count = applications.filter(a => a.status === stage).length;
          if (count === 0) return null;
          return (
            <button
              key={stage}
              className={`btn btn-sm ${activeStage === stage ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveStage(stage)}
              style={{ color: activeStage !== stage ? STAGE_COLORS[stage] : undefined }}
            >
              {STAGE_ICONS[stage]} {stage} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
          No applicants in this stage
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(app => {
            const profile = applicantProfiles[app.uid];
            return (
              <div key={app.id} style={{ padding: '16px', border: '1.5px solid var(--border)', borderRadius: 12, background: 'var(--surface)', borderLeft: `4px solid ${STAGE_COLORS[app.status]}` }}>
                {/* Applicant info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <Avatar user={profile} size="md" />
                  <div style={{ flex: 1 }}>
                    <div className="font-semibold">{profile?.displayName || 'Applicant'}</div>
                    <div className="text-xs text-secondary">{profile?.headline || 'Member'}</div>
                    <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                      Applied {app.appliedAt?.toDate ? formatDistanceToNow(app.appliedAt.toDate(), { addSuffix: true }) : 'recently'}
                    </div>
                  </div>
                  <a href={`/profile/${app.uid}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">View Profile →</a>
                </div>

                {/* Current status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="text-xs text-muted">Current stage:</span>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 12px',
                      borderRadius: 99,
                      fontSize: 12,
                      fontWeight: 700,
                      background: STAGE_COLORS[app.status] + '22',
                      color: STAGE_COLORS[app.status],
                      border: `1px solid ${STAGE_COLORS[app.status]}`,
                    }}>
                      {STAGE_ICONS[app.status]} {app.status?.charAt(0).toUpperCase() + app.status?.slice(1)}
                    </div>
                  </div>

                  {/* Move to stage buttons */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="text-xs text-muted" style={{ alignSelf: 'center' }}>Move to:</span>
                    {STAGES.filter(s => s !== app.status).map(stage => (
                      <button
                        key={stage}
                        disabled={updating === app.id}
                        onClick={() => handleStatusChange(app, stage)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 600,
                          border: `1px solid ${STAGE_COLORS[stage]}`,
                          color: STAGE_COLORS[stage],
                          background: 'transparent',
                          cursor: 'pointer',
                          opacity: updating === app.id ? 0.5 : 1,
                          transition: 'all 0.15s',
                        }}
                        onMouseEnter={e => { e.target.style.background = STAGE_COLORS[stage] + '22'; }}
                        onMouseLeave={e => { e.target.style.background = 'transparent'; }}
                      >
                        {STAGE_ICONS[stage]} {stage.charAt(0).toUpperCase() + stage.slice(1)}
                      </button>
                    ))}
                    {updating === app.id && <span className="spinner" style={{ width: 14, height: 14 }} />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PostJobModal({ onClose, onPost, currentUser, userProfile }) {
  const [form, setForm] = useState({
    title: '', company: '', location: '', type: 'Full-time',
    salary: '', description: '', requirements: '', applyUrl: ''
  });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handlePost = async () => {
    if (!form.title || !form.company || !form.description) { toast.error('Fill required fields'); return; }
    setLoading(true);
    try {
      await createJob({
        ...form,
        posterId: currentUser.uid,
        posterName: userProfile?.displayName || currentUser.displayName,
      });
      toast.success('Job posted!');
      onPost();
      onClose();
    } catch { toast.error('Failed to post job'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Post a Job</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Job Title *</label>
              <input className="input" value={form.title} onChange={set('title')} placeholder="Software Engineer" />
            </div>
            <div className="field">
              <label>Company *</label>
              <input className="input" value={form.company} onChange={set('company')} placeholder="Acme Corp" />
            </div>
            <div className="field">
              <label>Location</label>
              <input className="input" value={form.location} onChange={set('location')} placeholder="San Francisco, CA or Remote" />
            </div>
            <div className="field">
              <label>Job Type</label>
              <select className="input" value={form.type} onChange={set('type')}>
                {JOB_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Salary Range</label>
              <input className="input" value={form.salary} onChange={set('salary')} placeholder="$100k - $140k" />
            </div>
            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Description *</label>
              <textarea className="input textarea" value={form.description} onChange={set('description')} placeholder="Describe the role..." style={{ minHeight: 120 }} />
            </div>
            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Requirements</label>
              <textarea className="input textarea" value={form.requirements} onChange={set('requirements')} placeholder="5+ years experience..." />
            </div>
            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Apply URL (optional)</label>
              <input className="input" value={form.applyUrl} onChange={set('applyUrl')} placeholder="https://company.com/careers/..." />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handlePost} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Post Job'}
          </button>
        </div>
      </div>
    </div>
  );
}

function JobDetail({ job, currentUser, onApply, onSave }) {
  const isSaved = job.savedBy?.includes(currentUser?.uid);
  const isApplied = job.applicants?.includes(currentUser?.uid);
  const isOwner = currentUser?.uid === job.posterId;
  const [showApplicants, setShowApplicants] = useState(false);

  const timeAgo = job.createdAt?.toDate
    ? formatDistanceToNow(job.createdAt.toDate(), { addSuffix: true })
    : 'Recently';

  return (
    <div className="card job-detail">
      <div className="job-detail-header">
        <div className="job-logo">🏢</div>
        <div style={{ flex: 1 }}>
          <h2 className="job-detail-title">{job.title}</h2>
          <div className="job-meta">
            <span className="font-semibold">{job.company}</span>
            {job.location && <span>· {job.location}</span>}
          </div>
          <div className="job-tags">
            {job.type && <span className="badge badge-primary">{job.type}</span>}
            {job.salary && <span className="badge badge-green">{job.salary}</span>}
          </div>
          <div className="text-xs text-muted" style={{ marginTop: 6 }}>{timeAgo}</div>
        </div>
      </div>

      <div style={{ padding: '0 20px 16px', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {isOwner ? (
          <span className="badge badge-primary" style={{ padding: '6px 14px', fontSize: 13 }}>
            📋 Your Job Post
          </span>
        ) : isApplied ? (
          <button className="btn btn-outline btn-sm" disabled>✓ Applied</button>
        ) : (
          <button className="btn btn-primary btn-sm" onClick={() => onApply(job)}>
            {job.applyUrl ? '🔗 Easy Apply' : 'Apply Now'}
          </button>
        )}
        {!isOwner && (
          <button
            className={`btn btn-sm ${isSaved ? 'btn-outline' : 'btn-ghost'}`}
            onClick={() => onSave(job)}
          >
            {isSaved ? '🔖 Saved' : '🔖 Save'}
          </button>
        )}
        {isOwner && (
          <button
            className={`btn btn-sm ${showApplicants ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setShowApplicants(!showApplicants)}
          >
            👥 {showApplicants ? 'Hide' : 'Manage'} Applicants ({job.applicants?.length || 0})
          </button>
        )}
      </div>

      {/* Applicants management panel - only for job poster */}
      {isOwner && showApplicants && (
        <div style={{ margin: '0 20px 20px' }}>
          <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: 'var(--text-primary)' }}>
              👥 Manage Applicants
            </h3>
            <p className="text-xs text-muted" style={{ marginBottom: 14 }}>
              Click a stage button to move the applicant — they will be notified automatically.
            </p>
            <ApplicantsPanel job={job} currentUser={currentUser} />
          </div>
        </div>
      )}

      <div className="divider" style={{ margin: '0 20px' }} />

      <div style={{ padding: '20px' }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>About the job</h3>
        <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{job.description}</p>
        {job.requirements && (
          <>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '20px 0 12px' }}>Requirements</h3>
            <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{job.requirements}</p>
          </>
        )}
        <div style={{ marginTop: 16, fontSize: 13, color: 'var(--text-muted)' }}>
          Posted by {job.posterName} · {job.applicants?.length || 0} applicant{job.applicants?.length !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}

export default function JobsPage() {
  const { currentUser, userProfile } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showPostModal, setShowPostModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    const unsub = getJobs((j) => {
      setJobs(j);
      setLoading(false);
      if (j.length && !selectedJob) setSelectedJob(j[0]);
    });
    return unsub;
  }, []);

  const filtered = jobs.filter(j =>
    (!filter || j.title.toLowerCase().includes(filter.toLowerCase()) ||
      j.company.toLowerCase().includes(filter.toLowerCase())) &&
    (!typeFilter || j.type === typeFilter)
  );

  const handleApply = async (job) => {
    if (job.applyUrl) { window.open(job.applyUrl, '_blank'); }
    await applyToJob(job.id, currentUser.uid, {
      jobTitle: job.title,
      company: job.company,
    });
    toast.success('Application submitted!');
    setSelectedJob(j => j?.id === job.id
      ? { ...j, applicants: [...(j.applicants || []), currentUser.uid] }
      : j
    );
  };

  const handleSave = async (job) => {
    const isSaved = job.savedBy?.includes(currentUser.uid);
    if (isSaved) {
      await unsaveJob(job.id, currentUser.uid);
      toast.success('Job removed from saved');
    } else {
      await saveJob(job.id, currentUser.uid);
      toast.success('Job saved!');
    }
  };

  return (
    <div className="app-layout">
      <div className="page-container two-col" style={{ maxWidth: 1100 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>Jobs</h2>
              <button className="btn btn-primary btn-sm" onClick={() => setShowPostModal(true)}>+ Post Job</button>
            </div>
            <input
              className="input"
              placeholder="🔍 Search jobs..."
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button className={`btn btn-sm ${!typeFilter ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTypeFilter('')}>All</button>
              {JOB_TYPES.map(t => (
                <button key={t} className={`btn btn-sm ${typeFilter === t ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTypeFilter(t)}>{t}</button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
              <span className="spinner spinner-lg" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: 40 }}>💼</div>
              <div style={{ marginTop: 12 }}>No jobs found. Be the first to post one!</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filtered.map(job => (
                <div
                  key={job.id}
                  className={`card job-list-item ${selectedJob?.id === job.id ? 'selected' : ''}`}
                  onClick={() => setSelectedJob(job)}
                >
                  <div className="job-logo-sm">🏢</div>
                  <div style={{ flex: 1 }}>
                    <div className="font-semibold text-sm">{job.title}</div>
                    <div className="text-xs text-secondary">{job.company} · {job.location}</div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      {job.type && <span className="badge badge-primary">{job.type}</span>}
                      {job.applicants?.includes(currentUser?.uid) && <span className="badge badge-green">Applied ✓</span>}
                      {job.posterId === currentUser?.uid && <span className="badge" style={{ background: '#FFF3CD', color: '#856404' }}>Your Post</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          {selectedJob ? (
            <div className="sticky-top">
              <JobDetail
                job={selectedJob}
                currentUser={currentUser}
                onApply={handleApply}
                onSave={handleSave}
              />
            </div>
          ) : (
            <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: 40 }}>👈</div>
              <div style={{ marginTop: 12 }}>Select a job to view details</div>
            </div>
          )}
        </div>
      </div>

      {showPostModal && (
        <PostJobModal
          onClose={() => setShowPostModal(false)}
          onPost={() => {}}
          currentUser={currentUser}
          userProfile={userProfile}
        />
      )}
    </div>
  );
}