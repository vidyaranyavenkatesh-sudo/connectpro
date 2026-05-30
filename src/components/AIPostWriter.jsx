import React, { useState } from 'react';
import toast from 'react-hot-toast';

export default function AIPostWriter({ onUse, onClose }) {
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState('professional');
  const [length, setLength] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');

  const tones = [
    { key: 'professional', label: '👔 Professional' },
    { key: 'casual', label: '😊 Casual' },
    { key: 'inspirational', label: '✨ Inspirational' },
    { key: 'educational', label: '📚 Educational' },
    { key: 'storytelling', label: '📖 Storytelling' },
  ];

  const lengths = [
    { key: 'short', label: 'Short', desc: '1-2 sentences' },
    { key: 'medium', label: 'Medium', desc: '3-5 sentences' },
    { key: 'long', label: 'Long', desc: 'Full post' },
  ];

  const handleGenerate = async () => {
    if (!topic.trim()) { toast.error('Enter a topic first'); return; }
    setLoading(true);
    setResult('');
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: `Write a ${tone} LinkedIn-style professional post about: "${topic}". 
Length: ${length === 'short' ? '1-2 sentences' : length === 'medium' ? '3-5 sentences' : 'a full detailed post with paragraphs'}.
Style: ${tone}.
Rules:
- No hashtags unless it feels natural
- No emojis unless casual tone
- Sound human and authentic
- No mention of any specific company names or roles
- Just write the post text, nothing else, no introduction or explanation`
          }]
        })
      });
      const data = await response.json();
      const text = data.content?.[0]?.text || '';
      setResult(text);
    } catch (err) {
      toast.error('AI generation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = () => {
    handleGenerate();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#6D28D9,#0A66C2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>✨</div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>AI Post Writer</h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Powered by Claude</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label>What do you want to post about?</label>
            <textarea
              className="input textarea"
              placeholder="e.g. I just finished a big project and learned a lot about teamwork..."
              value={topic}
              onChange={e => setTopic(e.target.value)}
              rows={3}
            />
          </div>

          <div className="field">
            <label>Tone</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {tones.map(t => (
                <button key={t.key} onClick={() => setTone(t.key)}
                  style={{ padding: '6px 14px', borderRadius: 99, fontSize: 13, fontWeight: 600, border: `1.5px solid ${tone === t.key ? 'var(--primary)' : 'var(--border)'}`, background: tone === t.key ? 'var(--primary)' : 'transparent', color: tone === t.key ? 'white' : 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s' }}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Length</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {lengths.map(l => (
                <button key={l.key} onClick={() => setLength(l.key)}
                  style={{ flex: 1, padding: '8px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: `1.5px solid ${length === l.key ? 'var(--primary)' : 'var(--border)'}`, background: length === l.key ? 'var(--primary-light)' : 'transparent', color: length === l.key ? 'var(--primary)' : 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center' }}>
                  <div>{l.label}</div>
                  <div style={{ fontSize: 10, opacity: 0.7, marginTop: 2 }}>{l.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {result && (
            <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>✨ Generated Post</div>
              <p style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{result}</p>
            </div>
          )}
        </div>
        <div className="modal-footer" style={{ flexWrap: 'wrap', gap: 8 }}>
          {result ? (
            <>
              <button className="btn btn-ghost btn-sm" onClick={handleRegenerate} disabled={loading}>
                🔄 Regenerate
              </button>
              <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { onUse(result); onClose(); }}>
                Use This Post
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" onClick={handleGenerate} disabled={loading || !topic.trim()}>
                {loading ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Generating...</> : '✨ Generate Post'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}