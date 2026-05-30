import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getAllPosts, createPost, deletePost,
  editPost, repostPost, saveDraft, getDrafts, deleteDraft,
  reportPost, addComment, voteOnPoll, reactToPost,
  savePost, unsavePost
} from '../firebase/services';
import { uploadImage } from '../utils/cloudinary';
import Avatar from '../components/shared/Avatar';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import './HomePage.css';
import AIPostWriter from '../components/AIPostWriter';
import { PostSkeleton } from '../components/shared/Skeleton';

const REACTIONS = ['👍', '❤️', '👏', '💡', '🎉'];

function CreatePost() {
  const { currentUser, userProfile } = useAuth();
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [showAIWriter, setShowAIWriter] = useState(false);
  const [showDrafts, setShowDrafts] = useState(false);
  const [drafts, setDrafts] = useState([]);

  useEffect(() => {
    const unsub = getDrafts(currentUser.uid, setDrafts);
    return () => unsub?.();
  }, [currentUser.uid]);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image too large (max 5MB)'); return; }
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handlePost = async (e) => {
    e.preventDefault();
    if (!text.trim() && !image && !showPoll) { toast.error('Write something first'); return; }
    if (showPoll && pollOptions.filter(o => o.trim()).length < 2) { toast.error('Add at least 2 poll options'); return; }
    setUploading(true);
    try {
      let imageUrl = null;
      if (image) imageUrl = await uploadImage(image);
      await createPost({
        text: text.trim(),
        authorId: currentUser.uid,
        authorName: userProfile?.displayName || 'Anonymous',
        authorPhotoURL: userProfile?.photoURL || '',
        imageUrl,
        poll: showPoll ? {
          options: pollOptions
            .filter(o => o.trim())
            .map(o => ({ text: o.trim(), votes: 0, voters: [] }))
        } : null,
      });
      setText('');
      setImage(null);
      setImagePreview(null);
      setShowPoll(false);
      setPollOptions(['', '']);
      toast.success('Posted!');
    } catch {
      toast.error('Failed to post');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!text.trim() && !imagePreview) { toast.error('Nothing to save'); return; }
    try {
      await saveDraft(currentUser.uid, { text, imagePreview, poll: showPoll ? pollOptions : null });
      toast.success('Draft saved');
      setText('');
      setImage(null);
      setImagePreview(null);
      setShowPoll(false);
      setPollOptions(['', '']);
    } catch {
      toast.error('Failed to save draft');
    }
  };

  const handleLoadDraft = (draft) => {
    setText(draft.text || '');
    setImagePreview(draft.imagePreview || null);
    if (draft.poll) { setShowPoll(true); setPollOptions(draft.poll); }
    deleteDraft(draft.id);
    setShowDrafts(false);
    toast.success('Draft loaded');
  };

  return (
    <div className="card create-post">
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <Avatar src={userProfile?.photoURL} name={userProfile?.displayName} size={44} />
        <form onSubmit={handlePost} style={{ flex: 1 }}>
          <textarea
            className="input textarea"
            placeholder="What's on your mind?"
            value={text}
            onChange={e => setText(e.target.value)}
            rows={3}
            style={{ resize: 'none', marginBottom: 12 }}
          />

          {imagePreview && (
            <div style={{ position: 'relative', marginBottom: 12 }}>
              <img src={imagePreview} alt="Preview" style={{ width: '100%', maxHeight: 300, objectFit: 'cover', borderRadius: 12 }} />
              <button type="button" onClick={() => { setImage(null); setImagePreview(null); }}
                style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none', cursor: 'pointer', fontSize: 14 }}>✕</button>
            </div>
          )}

          {showPoll && (
            <div style={{ marginBottom: 12, padding: 12, background: 'var(--bg)', borderRadius: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>📊 Poll Options</div>
              {pollOptions.map((opt, i) => (
                <input key={i} className="input" placeholder={`Option ${i + 1}`} value={opt}
                  onChange={e => setPollOptions(opts => opts.map((o, idx) => idx === i ? e.target.value : o))}
                  style={{ marginBottom: 6 }} />
              ))}
              {pollOptions.length < 4 && (
                <button type="button" onClick={() => setPollOptions([...pollOptions, ''])} className="btn btn-ghost btn-sm">+ Add Option</button>
              )}
            </div>
          )}

          <button type="button" onClick={() => setShowAIWriter(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 99, fontSize: 13, fontWeight: 600, border: '1px solid var(--border)', background: 'linear-gradient(135deg,#6D28D9,#0A66C2)', color: 'white', cursor: 'pointer', fontFamily: 'inherit', marginBottom: 8 }}>
            ✨ AI Write
          </button>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                📷 Photo
                <input type="file" accept="image/*" onChange={handleImageSelect} style={{ display: 'none' }} />
              </label>
              <button type="button" onClick={() => { setShowPoll(!showPoll); if (showPoll) setPollOptions(['', '']); }} className="btn btn-ghost btn-sm">📊 Poll</button>
              {drafts.length > 0 && (
                <button type="button" onClick={() => setShowDrafts(!showDrafts)} className="btn btn-ghost btn-sm">📝 Drafts ({drafts.length})</button>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={handleSaveDraft} className="btn btn-ghost btn-sm" disabled={!text.trim() && !imagePreview}>💾 Save Draft</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={uploading || (!text.trim() && !image && !showPoll)}>
                {uploading ? 'Posting...' : 'Post'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {showDrafts && drafts.length > 0 && (
        <div style={{ marginTop: 16, padding: 12, background: 'var(--bg)', borderRadius: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>📝 Your Drafts</div>
          {drafts.map(draft => (
            <div key={draft.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 8, borderBottom: '1px solid var(--border-light)' }}>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                {draft.text?.substring(0, 50) || 'Draft with image'}...
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => handleLoadDraft(draft)} className="btn btn-ghost btn-sm">Load</button>
                <button onClick={() => deleteDraft(draft.id)} className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAIWriter && (
        <AIPostWriter onUse={(t) => setText(t)} onClose={() => setShowAIWriter(false)} />
      )}
    </div>
  );
}

function Post({ post }) {
  const { currentUser, userProfile } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || '');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [showReactionPicker, setShowReactionPicker] = useState(false);

  const isAuthor = currentUser?.uid === post.authorId;
  const myReaction = post.reactions?.[currentUser?.uid];
  const reactionCounts = {};
  Object.values(post.reactions || {}).forEach(r => {
    reactionCounts[r] = (reactionCounts[r] || 0) + 1;
  });
  const isSaved = post.savedBy?.includes(currentUser?.uid);
  const totalVotes = post.poll?.options?.reduce((sum, o) => sum + (o.votes || 0), 0) || 0;

  const handleReact = async (emoji) => {
    try {
      await reactToPost(post.id, currentUser.uid, myReaction === emoji ? null : emoji);
      setShowReactionPicker(false);
    } catch { toast.error('Failed to react'); }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      await addComment(post.id, {
        id: uuidv4(),
        authorId: currentUser.uid,
        authorName: userProfile?.displayName || 'Anonymous',
        authorPhotoURL: userProfile?.photoURL || '',
        text: comment.trim(),
        createdAt: new Date().toISOString(),
      });
      setComment('');
    } catch { toast.error('Failed to comment'); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await deletePost(post.id);
      toast.success('Post deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleEdit = async () => {
    if (!editText.trim()) { toast.error('Post cannot be empty'); return; }
    try {
      await editPost(post.id, editText.trim());
      setEditing(false);
      toast.success('Post updated');
    } catch { toast.error('Failed to update'); }
  };

  const handleRepost = async () => {
    try {
      await repostPost(currentUser.uid, userProfile?.displayName || 'Anonymous', post);
      toast.success('Reposted!');
      setMenuOpen(false);
    } catch { toast.error('Failed to repost'); }
  };

  const handleReport = async () => {
    if (!reportReason) { toast.error('Select a reason'); return; }
    try {
      await reportPost(post.id, currentUser.uid, reportReason);
      toast.success('Post reported');
      setShowReportModal(false);
      setMenuOpen(false);
    } catch { toast.error('Failed to report'); }
  };

  const handleVote = async (optionIndex) => {
    try {
      await voteOnPoll(post.id, optionIndex, currentUser.uid);
    } catch { toast.error('Failed to vote'); }
  };

  const handleSave = async () => {
    try {
      if (isSaved) {
        await unsavePost(post.id, currentUser.uid);
        toast.success('Post unsaved');
      } else {
        await savePost(post.id, currentUser.uid);
        toast.success('Post saved!');
      }
      setMenuOpen(false);
    } catch { toast.error('Failed'); }
  };

  return (
    <div className="card post">
      <div className="post-header">
        <Avatar src={post.authorPhotoURL} name={post.authorName} size={44} />
        <div style={{ flex: 1 }}>
          <div className="font-semibold">{post.authorName}</div>
          <div className="text-xs text-muted">
            {post.createdAt?.toDate ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
            {post.edited && <span style={{ marginLeft: 6, fontStyle: 'italic' }}>(edited)</span>}
            {post.repost && <span style={{ marginLeft: 6, color: 'var(--primary)' }}>🔁 Reposted</span>}
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <button onClick={() => setMenuOpen(!menuOpen)} className="btn btn-ghost btn-sm">⋯</button>
          {menuOpen && (
            <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', right: 0, zIndex: 10 }}>
              <button onClick={handleSave} className="dropdown-item">{isSaved ? '🔖 Unsave' : '🔖 Save'}</button>
              {isAuthor ? (
                <>
                  <button onClick={() => { setEditing(true); setMenuOpen(false); }} className="dropdown-item">✏️ Edit</button>
                  <button onClick={handleDelete} className="dropdown-item" style={{ color: 'var(--danger)' }}>🗑 Delete</button>
                </>
              ) : (
                <>
                  <button onClick={handleRepost} className="dropdown-item">🔁 Repost</button>
                  <button onClick={() => { setShowReportModal(true); setMenuOpen(false); }} className="dropdown-item" style={{ color: 'var(--danger)' }}>⚠️ Report</button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {editing ? (
        <div style={{ marginTop: 12 }}>
          <textarea className="input textarea" value={editText} onChange={e => setEditText(e.target.value)} rows={4} />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button onClick={handleEdit} className="btn btn-primary btn-sm">Save</button>
            <button onClick={() => { setEditing(false); setEditText(post.text); }} className="btn btn-ghost btn-sm">Cancel</button>
          </div>
        </div>
      ) : (
        <>
          {post.text && <p className="post-text">{post.text}</p>}
          {post.imageUrl && <img src={post.imageUrl} alt="Post" className="post-image" />}
          {post.poll && (
            <div style={{ marginTop: 12, padding: 12, background: 'var(--bg)', borderRadius: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>📊 Poll</div>
              {post.poll.options?.map((opt, i) => {
                const percentage = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                const voted = opt.voters?.includes(currentUser.uid);
                return (
                  <div key={i} onClick={() => handleVote(i)}
                    style={{ position: 'relative', marginBottom: 8, padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${voted ? 'var(--primary)' : 'var(--border)'}`, background: voted ? 'var(--primary-light)' : 'white', cursor: 'pointer', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${percentage}%`, background: voted ? 'var(--primary)' : 'var(--border-light)', opacity: 0.3, transition: 'width 0.3s' }} />
                    <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: voted ? 600 : 400 }}>
                      <span>{opt.text}</span>
                      <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{percentage}%</span>
                    </div>
                  </div>
                );
              })}
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>{totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}</div>
            </div>
          )}
        </>
      )}

      <div className="post-actions" style={{ position: 'relative' }}>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <button className={`post-action ${myReaction ? 'active' : ''}`} onClick={() => setShowReactionPicker(!showReactionPicker)}>
            {myReaction || '👍'} {myReaction ? 'Liked' : 'Like'}
          </button>
          {showReactionPicker && (
            <div style={{ position: 'absolute', bottom: '100%', left: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 99, padding: '6px 10px', display: 'flex', gap: 6, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 20, marginBottom: 4 }}>
              {REACTIONS.map(emoji => (
                <button key={emoji} onClick={() => handleReact(emoji)}
                  style={{ background: myReaction === emoji ? 'var(--primary-light)' : 'none', border: 'none', cursor: 'pointer', fontSize: 20, padding: '2px 4px', borderRadius: 6, transition: 'transform 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.3)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="post-action" onClick={() => setShowComments(!showComments)}>
          💬 Comment {post.comments?.length > 0 && `(${post.comments.length})`}
        </button>
        <button className="post-action" onClick={handleRepost}>🔁 Repost</button>
      </div>

      {Object.keys(reactionCounts).length > 0 && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, paddingTop: 8, borderTop: '1px solid var(--border-light)' }}>
          {Object.entries(reactionCounts).map(([emoji, count]) => (
            <span key={emoji} style={{ marginRight: 12 }}>{emoji} {count}</span>
          ))}
        </div>
      )}

      {showComments && (
        <div className="comments-section">
          {post.comments?.map(c => (
            <div key={c.id} className="comment">
              <Avatar src={c.authorPhotoURL} name={c.authorName} size={32} />
              <div style={{ flex: 1 }}>
                <div className="font-semibold text-sm">{c.authorName}</div>
                <p className="text-sm">{c.text}</p>
              </div>
            </div>
          ))}
          <form onSubmit={handleComment} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <Avatar src={userProfile?.photoURL} name={userProfile?.displayName} size={32} />
            <input className="input" placeholder="Write a comment..." value={comment} onChange={e => setComment(e.target.value)} style={{ flex: 1 }} />
            <button type="submit" className="btn btn-primary btn-sm">Post</button>
          </form>
        </div>
      )}

      {showReportModal && (
        <div className="modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Report Post</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowReportModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="field">
                <label>Why are you reporting this post?</label>
                <select className="input" value={reportReason} onChange={e => setReportReason(e.target.value)}>
                  <option value="">Select a reason</option>
                  <option value="spam">Spam or misleading</option>
                  <option value="harassment">Harassment or hate speech</option>
                  <option value="inappropriate">Inappropriate content</option>
                  <option value="violence">Violence or dangerous behavior</option>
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

export default function HomePage() {
  const { currentUser } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const unsub = getAllPosts((p) => {
      setPosts(p);
      setLoading(false);
    });
    return () => unsub?.();
  }, []);

  const filteredPosts = posts.filter(p => {
    if (filter === 'following') return p.authorId !== currentUser.uid;
    if (filter === 'my') return p.authorId === currentUser.uid;
    return true;
  });

  return (
    <div className="page home-page">
      <div className="container">
        <div className="home-content">
          <div className="feed">
            <CreatePost />
            <div className="card" style={{ padding: '12px 16px', display: 'flex', gap: 8, marginBottom: 16 }}>
              {[['all', 'All Posts'], ['following', 'Following'], ['my', 'My Posts']].map(([key, label]) => (
                <button key={key} onClick={() => setFilter(key)} className={`btn btn-sm ${filter === key ? 'btn-primary' : 'btn-ghost'}`}>
                  {label}
                </button>
              ))}
            </div>
            {loading ? (
              <><PostSkeleton /><PostSkeleton /><PostSkeleton /></>
            ) : filteredPosts.length === 0 ? (
              <div className="card" style={{ padding: 40, textAlign: 'center' }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
                <div className="font-semibold" style={{ marginBottom: 8 }}>No posts yet</div>
                <div className="text-muted text-sm">Be the first to share something!</div>
              </div>
            ) : (
              filteredPosts.map(post => <Post key={post.id} post={post} />)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}