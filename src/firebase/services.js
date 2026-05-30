import {
  collection, doc, addDoc, getDoc, getDocs, updateDoc, deleteDoc,
  query, where, orderBy, limit, onSnapshot, serverTimestamp,
  arrayUnion, arrayRemove, writeBatch, setDoc, increment
} from 'firebase/firestore';
import { db } from './config';

export const getUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const updateUserProfile = async (uid, data) => {
  await updateDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() });
};

export const searchUsers = async (searchTerm, filters = {}) => {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, orderBy('displayName'), limit(30));
  const snap = await getDocs(q);
  const term = searchTerm.toLowerCase();
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(u => {
      const matchesTerm = !term || u.displayName?.toLowerCase().includes(term) || u.headline?.toLowerCase().includes(term);
      const matchesLocation = !filters.location || u.location?.toLowerCase().includes(filters.location.toLowerCase());
      const matchesHeadline = !filters.headline || u.headline?.toLowerCase().includes(filters.headline.toLowerCase());
      return matchesTerm && matchesLocation && matchesHeadline;
    });
};

export const getSuggestedUsers = async (uid, connections = []) => {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, limit(12));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(u => u.id !== uid && !connections.includes(u.id)).slice(0, 8);
};

export const getMutualConnections = async (uid1, uid2) => {
  const [p1, p2] = await Promise.all([getUserProfile(uid1), getUserProfile(uid2)]);
  const c1 = p1?.connections || [];
  const c2 = p2?.connections || [];
  const mutualIds = c1.filter(id => c2.includes(id));
  const profiles = await Promise.all(mutualIds.slice(0, 3).map(id => getUserProfile(id)));
  return profiles.filter(Boolean);
};

export const recordProfileView = async (viewerUid, profileUid) => {
  if (viewerUid === profileUid) return;
  try {
    const viewerDoc = await getDoc(doc(db, 'users', viewerUid));
    const viewerData = viewerDoc.exists() ? viewerDoc.data() : {};
    const viewRef = doc(db, 'profileViews', `${viewerUid}_${profileUid}`);
    await setDoc(viewRef, {
      viewerUid,
      profileUid,
      viewerName: viewerData.displayName || viewerData.name || '',
      viewerPhoto: viewerData.photoURL || '',
      viewerHeadline: viewerData.headline || '',
      viewedAt: serverTimestamp()
    }, { merge: true });
  } catch (err) {
    console.error('Error recording view:', err);
  }
};

export const getProfileViewers = async (profileUid) => {
  const q = query(
    collection(db, 'profileViews'),
    where('profileUid', '==', profileUid),
    orderBy('viewedAt', 'desc'),
    limit(20)
  );
  const snap = await getDocs(q);
  const viewers = await Promise.all(
    snap.docs.map(async d => {
      const data = d.data();
      const profile = await getUserProfile(data.viewerUid);
      return profile ? {
        ...data,
        id: d.id,
        displayName: profile.displayName || data.viewerName || 'Member',
        photoURL: profile.photoURL || data.viewerPhoto || '',
        headline: profile.headline || data.viewerHeadline || 'Member',
      } : null;
    })
  );
  return viewers.filter(Boolean);
};

export const sendConnectionRequest = async (fromUid, toUid) => {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', fromUid), { sentRequests: arrayUnion(toUid) });
  batch.update(doc(db, 'users', toUid), { connectionRequests: arrayUnion(fromUid) });
  await batch.commit();
  await createNotification(toUid, { type: 'connection_request', fromUid, message: 'sent you a connection request' });
};

export const acceptConnectionRequest = async (uid, fromUid) => {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { connections: arrayUnion(fromUid), connectionRequests: arrayRemove(fromUid) });
  batch.update(doc(db, 'users', fromUid), { connections: arrayUnion(uid), sentRequests: arrayRemove(uid) });
  await batch.commit();
  await createNotification(fromUid, { type: 'connection_accepted', fromUid: uid, message: 'accepted your connection request' });
};

export const declineConnectionRequest = async (uid, fromUid) => {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { connectionRequests: arrayRemove(fromUid) });
  batch.update(doc(db, 'users', fromUid), { sentRequests: arrayRemove(uid) });
  await batch.commit();
};

export const removeConnection = async (uid, targetUid) => {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { connections: arrayRemove(targetUid) });
  batch.update(doc(db, 'users', targetUid), { connections: arrayRemove(uid) });
  await batch.commit();
};

export const followUser = async (followerUid, targetUid) => {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', followerUid), { following: arrayUnion(targetUid) });
  batch.update(doc(db, 'users', targetUid), { followers: arrayUnion(followerUid) });
  await batch.commit();
  await createNotification(targetUid, { type: 'follow', fromUid: followerUid, message: 'started following you' });
};

export const unfollowUser = async (followerUid, targetUid) => {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', followerUid), { following: arrayRemove(targetUid) });
  batch.update(doc(db, 'users', targetUid), { followers: arrayRemove(followerUid) });
  await batch.commit();
};

export const setOnlineStatus = async (uid, isOnline) => {
  const { ref, set, onDisconnect, serverTimestamp: rtdbTimestamp } = await import('firebase/database');
  const { rtdb } = await import('./config');
  const userStatusRef = ref(rtdb, `status/${uid}`);
  if (isOnline) {
    await set(userStatusRef, { isOnline: true, lastSeen: rtdbTimestamp() });
    await onDisconnect(userStatusRef).set({ isOnline: false, lastSeen: rtdbTimestamp() });
  } else {
    await set(userStatusRef, { isOnline: false, lastSeen: rtdbTimestamp() });
  }
  await updateDoc(doc(db, 'users', uid), { isOnline, lastSeen: serverTimestamp() });
};

export const watchOnlineStatus = (uid, callback) => {
  import('firebase/database').then(({ ref, onValue }) => {
    import('./config').then(({ rtdb }) => {
      const userStatusRef = ref(rtdb, `status/${uid}`);
      onValue(userStatusRef, (snap) => {
        const data = snap.val();
        callback(data?.isOnline || false);
      });
    });
  });
};

// ─── STORIES ─────────────────────────────────────────────────────────────────
export const createStory = async (data) => {
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 24);
  return addDoc(collection(db, 'stories'), { ...data, expiresAt, createdAt: serverTimestamp(), views: [] });
};

export const getActiveStories = (callback) => {
  const now = new Date();
  const q = query(collection(db, 'stories'), where('expiresAt', '>', now), orderBy('expiresAt', 'desc'), limit(30));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const viewStory = async (storyId, uid) => {
  await updateDoc(doc(db, 'stories', storyId), { views: arrayUnion(uid) });
};

// ─── POSTS ───────────────────────────────────────────────────────────────────
export const createPost = async (data) => {
  return addDoc(collection(db, 'posts'), { ...data, reactions: {}, comments: [], shares: 0, createdAt: serverTimestamp() });
};

export const getAllPosts = (callback) => {
  const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const getConnectionsPosts = (connections, uid, callback) => {
  const ids = [...(connections || []), uid].slice(0, 10);
  const q = query(collection(db, 'posts'), where('authorId', 'in', ids.length ? ids : [uid]), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const getHashtagPosts = (hashtag, callback) => {
  const q = query(collection(db, 'posts'), where('hashtags', 'array-contains', hashtag.toLowerCase()), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const getUserPosts = (uid, callback) => {
  const q = query(collection(db, 'posts'), where('authorId', '==', uid), orderBy('createdAt', 'desc'));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const reactToPost = async (postId, uid, reaction) => {
  const postRef = doc(db, 'posts', postId);
  const postSnap = await getDoc(postRef);
  if (!postSnap.exists()) return;
  const reactions = postSnap.data().reactions || {};
  const userReaction = Object.keys(reactions).find(r => reactions[r]?.includes(uid));
  if (userReaction) {
    reactions[userReaction] = reactions[userReaction].filter(id => id !== uid);
  }
  if (reaction && userReaction !== reaction) {
    if (!reactions[reaction]) reactions[reaction] = [];
    reactions[reaction].push(uid);
  }
  await updateDoc(postRef, { reactions });
  if (reaction && postSnap.data().authorId !== uid) {
    await createNotification(postSnap.data().authorId, { type: 'post_like', fromUid: uid, message: `reacted ${reaction} to your post`, postId });
  }
};

export const savePost = async (postId, uid) => {
  await updateDoc(doc(db, 'posts', postId), { savedBy: arrayUnion(uid) });
};

export const unsavePost = async (postId, uid) => {
  await updateDoc(doc(db, 'posts', postId), { savedBy: arrayRemove(uid) });
};

export const getSavedPosts = (uid, callback) => {
  const q = query(collection(db, 'posts'), where('savedBy', 'array-contains', uid), orderBy('createdAt', 'desc'));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const voteOnPoll = async (postId, uid, optionIndex) => {
  const postRef = doc(db, 'posts', postId);
  const postSnap = await getDoc(postRef);
  if (!postSnap.exists()) return;
  const poll = postSnap.data().poll;
  poll.options = poll.options.map((opt, i) => ({
    ...opt,
    votes: i === optionIndex
      ? [...(opt.votes || []).filter(v => v !== uid), uid]
      : (opt.votes || []).filter(v => v !== uid)
  }));
  await updateDoc(postRef, { poll });
};

export const deletePost = async (postId) => {
  await deleteDoc(doc(db, 'posts', postId));
};

export const addComment = async (postId, comment) => {
  await updateDoc(doc(db, 'posts', postId), { comments: arrayUnion(comment) });
  const post = await getDoc(doc(db, 'posts', postId));
  if (post.exists() && post.data().authorId !== comment.authorId) {
    await createNotification(post.data().authorId, { type: 'post_comment', fromUid: comment.authorId, message: 'commented on your post', postId });
  }
};

export const followHashtag = async (uid, hashtag) => {
  await updateDoc(doc(db, 'users', uid), { followedHashtags: arrayUnion(hashtag.toLowerCase()) });
};

export const unfollowHashtag = async (uid, hashtag) => {
  await updateDoc(doc(db, 'users', uid), { followedHashtags: arrayRemove(hashtag.toLowerCase()) });
};

// ─── JOBS ────────────────────────────────────────────────────────────────────
export const createJob = async (data) => {
  return addDoc(collection(db, 'jobs'), { ...data, applicants: [], savedBy: [], createdAt: serverTimestamp() });
};

export const getJobs = (callback) => {
  const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const applyToJob = async (jobId, uid, applicationData = {}) => {
  await updateDoc(doc(db, 'jobs', jobId), { applicants: arrayUnion(uid) });
  // Get job data to save posterUid so poster can read applications
  const jobSnap = await getDoc(doc(db, 'jobs', jobId));
  const jobData = jobSnap.exists() ? jobSnap.data() : {};
  const ref = await addDoc(collection(db, 'jobApplications'), {
    jobId,
    uid,
    posterUid: jobData.posterId || '',
    ...applicationData,
    status: 'applied',
    appliedAt: serverTimestamp()
  });
  return ref.id;
};

export const getJobApplications = (jobId, callback) => {
  const q = query(
    collection(db, 'jobApplications'),
    where('jobId', '==', jobId),
    orderBy('appliedAt', 'desc')
  );
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const updateApplicationStatus = async (appId, newStatus, applicantUid, jobTitle, posterUid) => {
  await updateDoc(doc(db, 'jobApplications', appId), {
    status: newStatus,
    updatedAt: serverTimestamp()
  });
  await createNotification(applicantUid, {
    type: 'application_update',
    fromUid: posterUid,
    message: `updated your application status for "${jobTitle}"`,
    status: newStatus,
    jobTitle,
  });
};

export const getUserApplications = (uid, callback) => {
  const q = query(
    collection(db, 'jobApplications'),
    where('uid', '==', uid),
    orderBy('appliedAt', 'desc')
  );
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const saveJob = async (jobId, uid) => {
  await updateDoc(doc(db, 'jobs', jobId), { savedBy: arrayUnion(uid) });
};

export const unsaveJob = async (jobId, uid) => {
  await updateDoc(doc(db, 'jobs', jobId), { savedBy: arrayRemove(uid) });
};

// ─── COMPANY PAGES ───────────────────────────────────────────────────────────
export const createCompanyPage = async (data) => {
  return addDoc(collection(db, 'companies'), { ...data, followers: [], createdAt: serverTimestamp() });
};

export const getCompanyPage = async (companyId) => {
  const snap = await getDoc(doc(db, 'companies', companyId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const getCompanyPages = (callback) => {
  const q = query(collection(db, 'companies'), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const followCompany = async (companyId, uid) => {
  await updateDoc(doc(db, 'companies', companyId), { followers: arrayUnion(uid) });
};

export const unfollowCompany = async (companyId, uid) => {
  await updateDoc(doc(db, 'companies', companyId), { followers: arrayRemove(uid) });
};

// ─── MESSAGES ────────────────────────────────────────────────────────────────
export const getOrCreateConversation = async (uid1, uid2) => {
  const ids = [uid1, uid2].sort();
  const convId = ids.join('_');
  const convRef = doc(db, 'conversations', convId);
  const snap = await getDoc(convRef);
  if (!snap.exists()) {
    await setDoc(convRef, { participants: ids, type: 'direct', createdAt: serverTimestamp(), lastMessage: '', lastMessageAt: serverTimestamp() });
  }
  return convId;
};

export const createGroupConversation = async (creatorUid, participantUids, groupName) => {
  const participants = [creatorUid, ...participantUids];
  const ref = await addDoc(collection(db, 'conversations'), {
    participants,
    type: 'group',
    groupName,
    groupAdmin: creatorUid,
    createdAt: serverTimestamp(),
    lastMessage: '',
    lastMessageAt: serverTimestamp()
  });
  return ref.id;
};

export const sendMessage = async (conversationId, message) => {
  await addDoc(collection(db, 'conversations', conversationId, 'messages'), { ...message, createdAt: serverTimestamp(), read: false });
  await updateDoc(doc(db, 'conversations', conversationId), { lastMessage: message.text || '📎 Media', lastMessageAt: serverTimestamp(), lastSenderId: message.senderId });
};

export const markMessagesRead = async (conversationId, uid) => {
  const q = query(collection(db, 'conversations', conversationId, 'messages'), where('senderId', '!=', uid), where('read', '==', false));
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach(d => batch.update(d.ref, { read: true }));
  await batch.commit();
};

export const getUnreadMessageCount = (uid, callback) => {
  const q = query(collection(db, 'conversations'), where('participants', 'array-contains', uid));
  return onSnapshot(q, async (snap) => {
    let total = 0;
    for (const conv of snap.docs) {
      const data = conv.data();
      if (data.lastSenderId !== uid && data.lastMessage) {
        const msgQ = query(collection(db, 'conversations', conv.id, 'messages'), where('senderId', '!=', uid), where('read', '==', false));
        const msgSnap = await getDocs(msgQ);
        total += msgSnap.size;
      }
    }
    callback(total);
  });
};

export const searchMessages = async (conversationId, searchTerm) => {
  const q = query(collection(db, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'desc'), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(m => m.text?.toLowerCase().includes(searchTerm.toLowerCase()));
};

export const getConversations = (uid, callback) => {
  const q = query(collection(db, 'conversations'), where('participants', 'array-contains', uid), orderBy('lastMessageAt', 'desc'));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const getMessages = (conversationId, callback) => {
  const q = query(collection(db, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'asc'), limit(100));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

// ─── NOTIFICATIONS ───────────────────────────────────────────────────────────
export const createNotification = async (toUid, data) => {
  await addDoc(collection(db, 'notifications'), { toUid, ...data, read: false, createdAt: serverTimestamp() });
};

export const sendCallNotification = async (fromUid, toUid, fromName, meetLink) => {
  await createNotification(toUid, {
    type: 'incoming_call',
    fromUid,
    message: 'is video calling you',
    meetLink,
    fromName,
  });
};

export const getNotifications = (uid, callback) => {
  const q = query(collection(db, 'notifications'), where('toUid', '==', uid), orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const markNotificationRead = async (notifId) => {
  await updateDoc(doc(db, 'notifications', notifId), { read: true });
};

export const markAllNotificationsRead = async (uid) => {
  const q = query(collection(db, 'notifications'), where('toUid', '==', uid), where('read', '==', false));
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach(d => batch.update(d.ref, { read: true }));
  await batch.commit();
};
// ─── BLOCK / REPORT ──────────────────────────────────────────────────────────
export const blockUser = async (uid, targetUid) => {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { blockedUsers: arrayUnion(targetUid) });
  batch.update(doc(db, 'users', uid), { connections: arrayRemove(targetUid) });
  batch.update(doc(db, 'users', targetUid), { connections: arrayRemove(uid) });
  await batch.commit();
};

export const unblockUser = async (uid, targetUid) => {
  await updateDoc(doc(db, 'users', uid), { blockedUsers: arrayRemove(targetUid) });
};

export const reportUser = async (reporterUid, targetUid, reason) => {
  await addDoc(collection(db, 'reports'), {
    reporterUid,
    targetUid,
    type: 'user',
    reason,
    createdAt: serverTimestamp(),
    status: 'pending'
  });
};

export const reportPost = async (reporterUid, postId, reason) => {
  await addDoc(collection(db, 'reports'), {
    reporterUid,
    postId,
    type: 'post',
    reason,
    createdAt: serverTimestamp(),
    status: 'pending'
  });
};
// ─── LOGIN ACTIVITY ───────────────────────────────────────────────────────────
export const recordLoginActivity = async (uid, data) => {
  await addDoc(collection(db, 'loginActivity'), {
    uid,
    ...data,
    createdAt: serverTimestamp()
  });
};

export const getLoginActivity = (uid, callback) => {
  const q = query(
    collection(db, 'loginActivity'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(20)
  );
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};
// ─── AUDIT LOGS ───────────────────────────────────────────────────────────────
export const createAuditLog = async (adminUid, action, targetId, details) => {
  await addDoc(collection(db, 'auditLogs'), {
    adminUid,
    action,
    targetId,
    details,
    createdAt: serverTimestamp()
  });
};
// ─── ADMIN WARNINGS ───────────────────────────────────────────────────────────
export const sendAdminWarning = async (adminUid, targetUid, reason) => {
  await createNotification(targetUid, {
    type: 'admin_warning',
    fromUid: adminUid,
    message: `Your account has received an official warning: "${reason}". Continued violations may result in account suspension.`,
    reason,
  });
};
// ─── POST UPDATES ─────────────────────────────────────────────────────────────
export const editPost = async (postId, newText) => {
  await updateDoc(doc(db, 'posts', postId), {
    text: newText,
    editedAt: serverTimestamp(),
    edited: true,
  });
};

export const repostPost = async (reposterUid, reposterName, originalPost) => {
  await addDoc(collection(db, 'posts'), {
    authorId: reposterUid,
    authorName: reposterName,
    text: originalPost.text,
    imageUrl: originalPost.imageUrl || null,
    repost: true,
    originalAuthorId: originalPost.authorId,
    originalAuthorName: originalPost.authorName,
    reactions: {},
    comments: [],
    createdAt: serverTimestamp(),
  });
};

export const saveDraft = async (uid, draft) => {
  const draftRef = doc(db, 'drafts', `${uid}_${Date.now()}`);
  await setDoc(draftRef, {
    uid,
    ...draft,
    createdAt: serverTimestamp(),
  });
  return draftRef.id;
};

export const getDrafts = (uid, callback) => {
  const q = query(collection(db, 'drafts'), where('uid', '==', uid), orderBy('createdAt', 'desc'));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const deleteDraft = async (draftId) => {
  await deleteDoc(doc(db, 'drafts', draftId));
};
// ─── MESSAGE REACTIONS ────────────────────────────────────────────────────────
export const reactToMessage = async (convId, msgId, uid, emoji) => {
  const msgRef = doc(db, 'conversations', convId, 'messages', msgId);
  const snap = await getDoc(msgRef);
  if (!snap.exists()) return;
  const reactions = snap.data().reactions || {};
  if (reactions[uid] === emoji) {
    delete reactions[uid];
  } else {
    reactions[uid] = emoji;
  }
  await updateDoc(msgRef, { reactions });
};

export const deleteMessage = async (convId, msgId) => {
  await updateDoc(doc(db, 'conversations', convId, 'messages', msgId), {
    text: 'This message was deleted',
    deleted: true,
    deletedAt: serverTimestamp(),
  });
};