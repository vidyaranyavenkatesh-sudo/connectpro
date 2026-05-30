// ─── INPUT SANITIZATION ───────────────────────────────────────────────────────
export const sanitizeText = (text) => {
  if (!text) return '';
  return text
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/<iframe/gi, '')
    .replace(/<object/gi, '')
    .replace(/<embed/gi, '')
    .trim();
};

export const sanitizeUrl = (url) => {
  if (!url) return '';
  const lower = url.toLowerCase().trim();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) return '';
  return url.startsWith('http://') || url.startsWith('https://')
    ? url
    : 'https://' + url;
};

export const validateEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const validatePassword = (password) => {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  return {
    valid: checks.length && score >= 3,
    score,
    checks,
    message: score < 2 ? 'Very weak' : score < 3 ? 'Weak' : score < 4 ? 'Fair' : score < 5 ? 'Strong' : 'Very strong'
  };
};

// ─── RATE LIMITING ────────────────────────────────────────────────────────────
const rateLimitStore = {};

export const checkRateLimit = (action, limit = 10, windowMs = 60000) => {
  const key = action;
  const now = Date.now();
  if (!rateLimitStore[key]) rateLimitStore[key] = [];
  rateLimitStore[key] = rateLimitStore[key].filter(t => now - t < windowMs);
  if (rateLimitStore[key].length >= limit) {
    const waitSec = Math.ceil((windowMs - (now - rateLimitStore[key][0])) / 1000);
    return { allowed: false, message: `Too many attempts. Wait ${waitSec}s.` };
  }
  rateLimitStore[key].push(now);
  return { allowed: true };
};

// ─── FILE VALIDATION ──────────────────────────────────────────────────────────
export const validateImageFile = (file) => {
  const ALLOWED_TYPES = [
    'image/jpeg', 'image/jpg', 'image/png',
    'image/gif', 'image/webp', 'image/heic',
    'image/heif', 'image/bmp', 'image/tiff'
  ];
  const MAX_SIZE = 10 * 1024 * 1024;
  if (file.type && !ALLOWED_TYPES.includes(file.type.toLowerCase())) {
    return { valid: false, message: `File type ${file.type} not allowed` };
  }
  if (file.size > MAX_SIZE) {
    return { valid: false, message: 'File must be under 10MB' };
  }
  return { valid: true };
};

export const validateVideoFile = (file) => {
  const ALLOWED_TYPES = ['video/mp4', 'video/webm', 'video/ogg'];
  const MAX_SIZE = 100 * 1024 * 1024;
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { valid: false, message: 'Only MP4, WebM, OGG allowed' };
  }
  if (file.size > MAX_SIZE) {
    return { valid: false, message: 'Video must be under 100MB' };
  }
  return { valid: true };
};

// ─── CONTENT LIMITS ───────────────────────────────────────────────────────────
export const LIMITS = {
  POST_TEXT: 3000,
  COMMENT_TEXT: 500,
  BIO: 2600,
  HEADLINE: 220,
  NAME: 100,
  MESSAGE: 2000,
  JOB_DESCRIPTION: 5000,
  COMPANY_DESCRIPTION: 2000,
  STORY_TEXT: 500,
};

export const truncate = (text, limit) => {
  if (!text) return '';
  return text.length > limit ? text.substring(0, limit) : text;
};

// ─── SPAM DETECTION ───────────────────────────────────────────────────────────
const recentMessages = {};

export const checkSpam = (uid, text) => {
  const now = Date.now();
  if (!recentMessages[uid]) recentMessages[uid] = [];
  recentMessages[uid] = recentMessages[uid].filter(m => now - m.time < 60000);
  const isDuplicate = recentMessages[uid].some(m => m.text === text);
  if (isDuplicate) return { isSpam: true, message: 'Please do not send duplicate messages' };
  if (recentMessages[uid].length >= 10) return { isSpam: true, message: 'You are sending messages too fast' };
  const suspiciousPatterns = ['bit.ly', 'tinyurl', 'goo.gl', 'ow.ly'];
  if (suspiciousPatterns.some(p => text.toLowerCase().includes(p))) {
    return { isSpam: true, message: 'Suspicious links are not allowed' };
  }
  recentMessages[uid].push({ text, time: now });
  return { isSpam: false };
};

export const containsProfanity = (text) => {
  const profanityList = ['spam', 'scam', 'fake'];
  return profanityList.some(word => text.toLowerCase().includes(word));
};

// ─── ACCOUNT LOCKOUT ──────────────────────────────────────────────────────────
const loginAttempts = {};

export const checkAccountLockout = (email) => {
  const key = email.toLowerCase();
  const now = Date.now();
  if (!loginAttempts[key]) loginAttempts[key] = { count: 0, lockedUntil: null };
  const record = loginAttempts[key];
  if (record.lockedUntil && now < record.lockedUntil) {
    const remaining = Math.ceil((record.lockedUntil - now) / 60000);
    return { locked: true, message: `Account locked. Try again in ${remaining} minute${remaining !== 1 ? 's' : ''}.` };
  }
  if (record.lockedUntil && now >= record.lockedUntil) {
    loginAttempts[key] = { count: 0, lockedUntil: null };
  }
  return { locked: false };
};

export const recordFailedLogin = (email) => {
  const key = email.toLowerCase();
  if (!loginAttempts[key]) loginAttempts[key] = { count: 0, lockedUntil: null };
  loginAttempts[key].count += 1;
  if (loginAttempts[key].count >= 10) {
    loginAttempts[key].lockedUntil = Date.now() + 15 * 60 * 1000;
    loginAttempts[key].count = 0;
    return { locked: true, message: 'Too many failed attempts. Account locked for 15 minutes.' };
  }
  return { locked: false, attemptsLeft: 10 - loginAttempts[key].count };
};

export const resetLoginAttempts = (email) => {
  const key = email.toLowerCase();
  loginAttempts[key] = { count: 0, lockedUntil: null };
};