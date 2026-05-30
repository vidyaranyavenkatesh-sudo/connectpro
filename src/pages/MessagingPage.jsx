import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';
import {
  getConversations, getMessages, sendMessage,
  getOrCreateConversation, reactToMessage, deleteMessage
} from '../firebase/services';
import { checkSpam } from '../utils/security';
import Avatar from '../components/shared/Avatar';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { MessageSkeleton } from '../components/shared/Skeleton';
import './MessagingPage.css';

const EMOJI_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '👏'];
const QUICK_EMOJIS = ['👍', '❤️', '😂', '🎉', '🔥', '👏', '💡', '✅'];
const CHAT_THEMES = [
  { name: 'Blue',   primary: '#0A66C2', light: '#EAF4FF' },
  { name: 'Green',  primary: '#057642', light: '#E6F4EA' },
  { name: 'Purple', primary: '#6D28D9', light: '#EDE9FE' },
  { name: 'Orange', primary: '#D97706', light: '#FFF8E1' },
  { name: 'Pink',   primary: '#DB2777', light: '#FDF2F8' },
];

function MessageBubble({ msg, isMe, convId, theme, onReply }) {
  const [showReactions, setShowReactions] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const { currentUser } = useAuth();

  const reactionCounts = {};
  if (msg.reactions) {
    Object.values(msg.reactions).forEach(emoji => {
      reactionCounts[emoji] = (reactionCounts[emoji] || 0) + 1;
    });
  }

  const handleReact = async (emoji) => {
    try {
      await reactToMessage(convId, msg.id, currentUser.uid, emoji);
      setShowReactions(false);
    } catch {
      toast.error('Failed to react');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await deleteMessage(convId, msg.id);
      setShowMenu(false);
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (msg.deleted) {
    return (
      <div style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
        <div style={{ padding: '8px 14px', borderRadius: 12, background: 'var(--bg)', color: 'var(--text-muted)', fontSize: 13, fontStyle: 'italic', border: '1px solid var(--border)' }}>
          🗑 This message was deleted
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: 8, position: 'relative' }}
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => { setShowMenu(false); setShowReactions(false); }}
    >
      {!isMe && (
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, flexShrink: 0, marginRight: 8, alignSelf: 'flex-end' }}>
          {msg.senderName?.[0]}
        </div>
      )}

      <div style={{ maxWidth: '70%', position: 'relative' }}>
        {msg.replyTo && (
          <div style={{ padding: '6px 10px', background: isMe ? 'rgba(255,255,255,0.2)' : 'var(--border-light)', borderRadius: '8px 8px 0 0', borderLeft: `3px solid ${isMe ? 'white' : theme.primary}`, fontSize: 11, color: isMe ? 'rgba(255,255,255,0.8)' : 'var(--text-muted)', marginBottom: -4 }}>
            ↩ {msg.replyTo.text?.substring(0, 50)}{msg.replyTo.text?.length > 50 ? '...' : ''}
          </div>
        )}

        <div style={{ padding: '10px 14px', borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: isMe ? theme.primary : 'var(--surface)', color: isMe ? 'white' : 'var(--text-primary)', fontSize: 14, lineHeight: 1.5, boxShadow: '0 1px 2px rgba(0,0,0,0.1)', border: isMe ? 'none' : '1px solid var(--border)' }}>
          {msg.text}
          {msg.imageUrl && (
            <img src={msg.imageUrl} alt="Attachment" style={{ width: '100%', borderRadius: 8, marginTop: 8, maxHeight: 200, objectFit: 'cover' }} />
          )}
        </div>

        {Object.keys(reactionCounts).length > 0 && (
          <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
            {Object.entries(reactionCounts).map(([emoji, count]) => (
              <span key={emoji} onClick={() => handleReact(emoji)}
                style={{ padding: '2px 6px', borderRadius: 99, background: 'var(--surface)', border: '1px solid var(--border)', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2 }}>
                {emoji} {count > 1 && count}
              </span>
            ))}
          </div>
        )}

        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4, textAlign: isMe ? 'right' : 'left' }}>
          {msg.createdAt?.toDate ? formatDistanceToNow(msg.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
          {isMe && msg.read && <span style={{ marginLeft: 4, color: theme.primary }}>✓✓</span>}
        </div>
      </div>

      {showMenu && (
        <div style={{ position: 'absolute', [isMe ? 'right' : 'left']: '100%', top: 0, display: 'flex', gap: 4, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 4, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', zIndex: 10, marginLeft: isMe ? 0 : 8, marginRight: isMe ? 8 : 0 }}>
          <button
            onClick={() => setShowReactions(!showReactions)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, padding: '2px 4px', borderRadius: 4 }}
            title="React">
            😊
          </button>
          <button
            onClick={() => onReply(msg)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, padding: '2px 4px', borderRadius: 4 }}
            title="Reply">
            ↩
          </button>
          {isMe && (
            <button
              onClick={handleDelete}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, padding: '2px 4px', borderRadius: 4, color: 'var(--danger)' }}
              title="Delete">
              🗑
            </button>
          )}

          {showReactions && (
            <div style={{ position: 'absolute', top: '100%', [isMe ? 'right' : 'left']: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 6, display: 'flex', gap: 4, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 20, marginTop: 4 }}>
              {EMOJI_REACTIONS.map(emoji => (
                <button key={emoji} onClick={() => handleReact(emoji)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: '2px 4px', borderRadius: 4, transition: 'transform 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.3)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function MessagingPage() {
  const { currentUser, userProfile } = useAuth();
  const location = useLocation();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const [showThemes, setShowThemes] = useState(false);
  const [theme, setTheme] = useState(CHAT_THEMES[0]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const bottomRef = useRef();
  const typingTimeout = useRef();

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getConversations(currentUser.uid, setConversations);
    return () => unsub?.();
  }, [currentUser]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const uid = params.get('uid');
    if (uid && currentUser) {
      getOrCreateConversation(currentUser.uid, uid).then(convId => {
        setActiveConv({ id: convId, participants: [currentUser.uid, uid] });
      });
    }
  }, [location.search, currentUser]);

  useEffect(() => {
    if (!activeConv) return;
    setLoadingMsgs(true);
    const unsub = getMessages(activeConv.id, (msgs) => {
      setMessages(msgs);
      setLoadingMsgs(false);
    });
    return () => unsub?.();
  }, [activeConv]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!newMsg.trim() || !activeConv || sending) return;

    const spamCheck = checkSpam(currentUser.uid, newMsg.trim());
    if (spamCheck.isSpam) { toast.error(spamCheck.message); return; }

    const otherUid = activeConv.participants?.find(p => p !== currentUser.uid);
    const myBlockList = userProfile?.blockedUsers || [];
    if (otherUid && myBlockList.includes(otherUid)) {
      toast.error('You cannot message this user');
      return;
    }

    setSending(true);
    try {
      await sendMessage(activeConv.id, {
        senderId: currentUser.uid,
        senderName: userProfile?.displayName || 'Anonymous',
        text: newMsg.trim(),
        replyTo: replyingTo
          ? { id: replyingTo.id, text: replyingTo.text, senderName: replyingTo.senderName }
          : null,
      });
      setNewMsg('');
      setReplyingTo(null);
    } catch {
      toast.error('Failed to send');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {}, 2000);
  };

  const filteredConvs = conversations.filter(c => {
    if (!search) return true;
    const other = c.participants?.find(p => p !== currentUser.uid);
    const otherName = c.participantProfiles?.[other]?.displayName || '';
    return (
      c.lastMessage?.toLowerCase().includes(search.toLowerCase()) ||
      otherName.toLowerCase().includes(search.toLowerCase())
    );
  });

  const otherUid = activeConv?.participants?.find(p => p !== currentUser.uid);
  const otherParticipant = activeConv?.participantProfiles?.[otherUid];

  return (
    <div className="page messaging-page">
      <div className="messaging-layout">

        {/* Conversations Sidebar */}
        <div className="conv-sidebar">
          <div style={{ padding: '16px 16px 8px' }}>
            <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 12 }}>Messages</h2>
            <input
              className="input"
              placeholder="🔍 Search conversations..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ fontSize: 13 }}
            />
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredConvs.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>💬</div>
                <div className="font-semibold" style={{ marginBottom: 4 }}>No conversations yet</div>
                <div className="text-sm">Connect with people to start messaging</div>
              </div>
            ) : filteredConvs.map(conv => {
              const other = conv.participants?.find(p => p !== currentUser.uid);
              const isActive = activeConv?.id === conv.id;
              const unread = conv.unreadCount?.[currentUser.uid] > 0;
              return (
                <div key={conv.id} onClick={() => setActiveConv(conv)}
                  style={{ display: 'flex', gap: 12, padding: '12px 16px', cursor: 'pointer', background: isActive ? 'var(--primary-light)' : 'transparent', borderLeft: `3px solid ${isActive ? theme.primary : 'transparent'}`, transition: 'all 0.15s' }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <Avatar
                      src={conv.participantProfiles?.[other]?.photoURL}
                      name={conv.participantProfiles?.[other]?.displayName}
                      size={44}
                    />
                    {conv.participantProfiles?.[other]?.isOnline && (
                      <div style={{ position: 'absolute', bottom: 1, right: 1, width: 10, height: 10, borderRadius: '50%', background: '#22c55e', border: '2px solid var(--surface)' }} />
                    )}
                  </div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                      <div style={{ fontWeight: unread ? 700 : 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {conv.participantProfiles?.[other]?.displayName || 'User'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0, marginLeft: 8 }}>
                        {conv.lastMessageAt?.toDate ? formatDistanceToNow(conv.lastMessageAt.toDate(), { addSuffix: false }) : ''}
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: unread ? 'var(--text-primary)' : 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: unread ? 600 : 400 }}>
                      {conv.lastMessage || 'No messages yet'}
                    </div>
                  </div>
                  {unread && (
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: theme.primary, flexShrink: 0, alignSelf: 'center' }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Chat Area */}
        {activeConv ? (
          <div className="chat-area">

            {/* Chat Header */}
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0, background: 'var(--surface)' }}>
              <Avatar src={otherParticipant?.photoURL} name={otherParticipant?.displayName} size={40} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{otherParticipant?.displayName || 'User'}</div>
                <div style={{ fontSize: 12, color: otherParticipant?.isOnline ? '#22c55e' : 'var(--text-muted)' }}>
                  {otherParticipant?.isOnline ? '● Online' : 'Offline'}
                </div>
              </div>
              <div style={{ position: 'relative' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowThemes(!showThemes)}>
                  🎨 Theme
                </button>
                {showThemes && (
                  <div style={{ position: 'absolute', top: '100%', right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 10, display: 'flex', gap: 8, zIndex: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', marginTop: 4 }}>
                    {CHAT_THEMES.map(t => (
                      <button key={t.name} onClick={() => { setTheme(t); setShowThemes(false); }}
                        title={t.name}
                        style={{ width: 28, height: 28, borderRadius: '50%', background: t.primary, border: theme.name === t.name ? '3px solid var(--text-primary)' : '2px solid transparent', cursor: 'pointer' }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column' }}>
              {loadingMsgs ? (
                <MessageSkeleton />
              ) : messages.length === 0 ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: 48, marginBottom: 16 }}>👋</div>
                  <div className="font-semibold" style={{ marginBottom: 4 }}>Start the conversation!</div>
                  <div className="text-sm">Say hello to get things going</div>
                </div>
              ) : (
                <>
                  {messages.map(msg => (
                    <MessageBubble
                      key={msg.id}
                      msg={msg}
                      isMe={msg.senderId === currentUser.uid}
                      convId={activeConv.id}
                      theme={theme}
                      onReply={setReplyingTo}
                    />
                  ))}
                  <div ref={bottomRef} />
                </>
              )}
            </div>

            {/* Reply Preview */}
            {replyingTo && (
              <div style={{ padding: '8px 20px', background: 'var(--bg)', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, borderLeft: `3px solid ${theme.primary}`, paddingLeft: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: theme.primary }}>
                    Replying to {replyingTo.senderName}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {replyingTo.text}
                  </div>
                </div>
                <button onClick={() => setReplyingTo(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 16 }}>✕</button>
              </div>
            )}

            {/* Message Input */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setShowEmojiPicker(!showEmojiPicker)}>😊</button>
                  {showEmojiPicker && (
                    <div style={{ position: 'absolute', bottom: '100%', left: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 10, display: 'flex', gap: 6, flexWrap: 'wrap', width: 200, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', marginBottom: 4, zIndex: 20 }}>
                      {QUICK_EMOJIS.map(emoji => (
                        <button key={emoji} onClick={() => { setNewMsg(m => m + emoji); setShowEmojiPicker(false); }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, padding: 4, borderRadius: 6, transition: 'transform 0.15s' }}
                          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.3)'}
                          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <textarea
                  className="input textarea"
                  placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
                  value={newMsg}
                  onChange={e => setNewMsg(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  style={{ flex: 1, resize: 'none', minHeight: 40, maxHeight: 120, fontSize: 14 }}
                />

                <button
                  onClick={handleSend}
                  className="btn btn-primary btn-sm"
                  disabled={!newMsg.trim() || sending}
                  style={{ background: theme.primary, flexShrink: 0, minWidth: 60 }}>
                  {sending ? <span className="spinner" style={{ width: 14, height: 14 }} /> : '➤'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 64, marginBottom: 20 }}>💬</div>
            <h3 style={{ fontWeight: 700, fontSize: 20, marginBottom: 8 }}>Your Messages</h3>
            <p className="text-sm">Select a conversation to start messaging</p>
          </div>
        )}
      </div>
    </div>
  );
}