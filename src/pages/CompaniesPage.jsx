import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getCompanyPages, createCompanyPage, followCompany, unfollowCompany } from '../firebase/services';
import { uploadImage } from '../utils/cloudinary';
import toast from 'react-hot-toast';

function CreateCompanyModal({ onClose, currentUser, userProfile }) {
  const [form, setForm] = useState({ name: '', industry: '', website: '', description: '', location: '' });
  const [logo, setLogo] = useState(null);
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleCreate = async () => {
    if (!form.name) { toast.error('Company name required'); return; }
    setLoading(true);
    try {
      let logoUrl = null;
      if (logo) logoUrl = await uploadImage(logo, 'companies');
      await createCompanyPage({
        ...form, logoUrl,
        adminUid: currentUser.uid,
        adminName: userProfile?.displayName || currentUser.displayName,
      });
      toast.success('Company page created!');
      onClose();
    } catch { toast.error('Failed to create page'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Create Company Page</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="field"><label>Company Name *</label><input className="input" value={form.name} onChange={set('name')} placeholder="Acme Corp" /></div>
          <div className="field"><label>Industry</label><input className="input" value={form.industry} onChange={set('industry')} placeholder="Technology" /></div>
          <div className="field"><label>Location</label><input className="input" value={form.location} onChange={set('location')} placeholder="San Francisco, CA" /></div>
          <div className="field"><label>Website</label><input className="input" value={form.website} onChange={set('website')} placeholder="https://acme.com" /></div>
          <div className="field"><label>Description</label><textarea className="input textarea" value={form.description} onChange={set('description')} placeholder="About your company..." /></div>
          <div className="field">
            <label>Company Logo</label>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', alignSelf: 'flex-start' }}>
              🖼 Upload Logo
              <input type="file" accept="image/*" onChange={e => setLogo(e.target.files[0])} style={{ display: 'none' }} />
            </label>
            {logo && <div className="text-xs text-secondary">{logo.name}</div>}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleCreate} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Create Page'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CompaniesPage() {
  const { currentUser, userProfile } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    const unsub = getCompanyPages((c) => { setCompanies(c); setLoading(false); });
    return unsub;
  }, []);

  const handleFollow = async (company) => {
    const isFollowing = company.followers?.includes(currentUser.uid);
    if (isFollowing) {
      await unfollowCompany(company.id, currentUser.uid);
      toast.success('Unfollowed');
    } else {
      await followCompany(company.id, currentUser.uid);
      toast.success('Following!');
    }
  };

  return (
    <div className="app-layout">
      <div className="page-container no-sidebar" style={{ maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 style={{ fontWeight: 800, fontSize: 24 }}>🏢 Company Pages</h1>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Page</button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><span className="spinner spinner-lg" /></div>
        ) : companies.length === 0 ? (
          <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🏢</div>
            <div className="font-semibold">No company pages yet</div>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowCreate(true)}>Create the first one</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {companies.map(company => {
              const isFollowing = company.followers?.includes(currentUser.uid);
              return (
                <div key={company.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ height: 80, background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }} />
                  <div style={{ padding: '0 20px 20px' }}>
                    <div style={{ width: 64, height: 64, borderRadius: 8, background: 'white', border: '3px solid var(--border)', marginTop: -32, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 12 }}>
                      {company.logoUrl ? <img src={company.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 28 }}>🏢</span>}
                    </div>
                    <div className="font-semibold" style={{ fontSize: 16 }}>{company.name}</div>
                    <div className="text-sm text-secondary">{company.industry}</div>
                    {company.location && <div className="text-xs text-muted">📍 {company.location}</div>}
                    <div className="text-xs text-muted" style={{ marginTop: 4 }}>{company.followers?.length || 0} followers</div>
                    {company.description && <p className="text-sm" style={{ marginTop: 8, lineHeight: 1.5, color: 'var(--text-secondary)' }}>{company.description.substring(0, 100)}{company.description.length > 100 ? '...' : ''}</p>}
                    <div className="flex gap-2" style={{ marginTop: 12 }}>
                      <button className={`btn btn-sm ${isFollowing ? 'btn-outline' : 'btn-primary'}`} onClick={() => handleFollow(company)}>
                        {isFollowing ? '✓ Following' : '+ Follow'}
                      </button>
                      {company.website && (
                        <a href={company.website.startsWith('http') ? company.website : 'https://' + company.website} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">🔗 Website</a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {showCreate && <CreateCompanyModal onClose={() => setShowCreate(false)} currentUser={currentUser} userProfile={userProfile} />}
    </div>
  );
}