# ConnectPro 🚀

A full-featured professional networking platform built with React and Firebase. Think LinkedIn, but completely free, modern, and open.

---

## 🌐 Live Demo

[connect-pro-india.netlify.app](https://connect-pro-india.netlify.app)

---

## ✨ Features

### 👤 Profiles
- Photo and banner upload via Cloudinary
- Headline, about, location, website
- Experience, education, skills sections
- Open to Work toggle
- Profile badges (Top Voice, etc.)
- Profile strength meter
- Recent profile viewers
- QR code share
- PDF resume export
- Custom profile tabs (Posts, About, Experience, Education, Skills)

### 📰 Feed & Posts
- Text, photo, video posts
- 24hr disappearing stories
- Polls with live vote percentages
- Post reactions (👍❤️👏💡🎉)
- Comments
- Edit posts after publishing
- Delete posts
- Repost / share others posts
- Save / bookmark posts
- Draft posts — save and finish later
- Report posts
- Hashtags
- Feed filter (All / Following / My Posts)
- AI Post Writer (5 tones, 3 lengths)

### 🤝 Network
- Send / Accept / Decline / Remove connections
- Follow without connecting
- Suggested people
- Mutual connections display
- Block / Unblock users

### 💬 Messaging
- Real-time 1-on-1 chat
- Group conversations
- Message reactions (hover to react)
- Reply to specific messages
- Delete sent messages
- Typing indicator
- Read receipts
- Online status
- Message search
- Emoji picker
- 5 chat color themes
- Video call integration
- Spam detection
- Block check on send

### 💼 Jobs
- Post job openings
- Browse and search jobs
- One-click Easy Apply
- Save / unsave jobs
- Filter by location type (Remote / Hybrid / On-site)
- Applicant management panel
- Stage management (Applied / Screening / Interview / Offer / Rejected)
- Applicant gets notification on status change
- Job Application Tracker (Kanban board)

### 📊 Analytics
- Profile views chart
- Unique visitors
- Post reach
- Connection growth
- Follower growth
- Period filters (7d / 30d / 90d)
- Profile viewers list
- Best performing posts

### 🔔 Notifications
- Connection requests (Accept / Decline inline)
- Post likes and comments
- Follow notifications
- Job application updates with stage badge
- Admin warnings
- Suspicious login alerts
- Incoming call notifications
- Filter tabs (All / Unread / Requests / Calls / Likes / Comments / Applications / Warnings / Security)

### 🏢 Company Pages
- Create company profile with logo
- Follow / Unfollow companies
- Post jobs from company page

### 🛡 Security
- Email / Password login
- Google Sign-in
- Email verification
- Password reset
- Password strength meter
- Show / hide password toggle
- Rate limiting (5 attempts per 5 min)
- Brute force warning after 3 fails
- Account lockout (15 mins after 10 fails)
- Banned users auto kicked
- Session timeout (30 min inactivity)
- Login activity log
- Suspicious login detection (new device alert)
- Block / Unblock users
- Report users and posts
- Spam detection in messages
- GDPR consent banner
- Data export
- Account deletion

### ⚙️ Settings (9 tabs)
- Account — name, email, headline
- Security — change password
- Appearance — dark / light mode
- Career — Open to Work, badges
- Privacy — visibility toggles
- Notifications — per type toggles
- Blocked — manage blocked users
- My Data — login activity, export JSON, delete account
- Legal — Terms, Privacy Policy, Cookie Policy, GDPR Rights

### 🎯 Onboarding
- 7-step interactive tour for new users
- Progress dots
- Skip option
- Navigates to each section

### 🎨 UI/UX
- Fully responsive (mobile + desktop)
- Dark mode
- Loading skeletons on all pages
- Bottom navigation on mobile
- Back to top button
- Smooth scroll animations
- Dropdown menus
- Toast notifications
- Modal system

### 👨‍💼 Admin Panel (restricted to admin UIDs)
- Overview — stats, recent reports, banned users
- Reports — view / resolve / dismiss / warn / ban from report
- Users — search, warn, ban, unban, delete
- Posts — search, view, delete any post
- Audit Log — all admin actions with color-coded display

---

## 🗂 Project Structure

src/
├── App.js
├── index.js
├── index.css
├── firebase/
│   ├── config.js
│   ├── auth.js
│   └── services.js
├── context/
│   └── AuthContext.jsx
├── utils/
│   ├── cloudinary.js
│   ├── security.js
│   └── resumeExport.js
├── hooks/
│   └── useInfiniteScroll.js
├── components/
│   ├── AIPostWriter.jsx
│   ├── shared/
│   │   ├── Avatar.jsx
│   │   ├── ConsentBanner.jsx
│   │   ├── OnboardingTour.jsx
│   │   ├── ProfileQR.jsx
│   │   └── Skeleton.jsx
│   └── layout/
│       ├── Navbar.jsx
│       ├── Navbar.css
│       └── MobileBottomNav.jsx
└── pages/
    ├── LandingPage.jsx
    ├── LoginPage.jsx
    ├── RegisterPage.jsx
    ├── VerifyEmailPage.jsx
    ├── HomePage.jsx
    ├── HomePage.css
    ├── ProfilePage.jsx
    ├── ProfilePage.css
    ├── NetworkPage.jsx
    ├── NetworkPage.css
    ├── JobsPage.jsx
    ├── JobsPage.css
    ├── JobTrackerPage.jsx
    ├── MessagingPage.jsx
    ├── MessagingPage.css
    ├── NotificationsPage.jsx
    ├── NotificationsPage.css
    ├── SettingsPage.jsx
    ├── SettingsPage.css
    ├── CompaniesPage.jsx
    ├── AnalyticsPage.jsx
    ├── AdminPage.jsx
    ├── TermsPage.jsx
    └── PrivacyPage.jsx

---

## 🚀 Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn
- Firebase project
- Cloudinary account (free)

### Installation

1. Clone the repo
   git clone https://github.com/yourusername/connectpro.git
   cd connectpro

2. Install dependencies
   npm install

3. Start development server
   npm start

### Environment
No .env file needed. Firebase and Cloudinary config is in src/firebase/config.js and src/utils/cloudinary.js.

---

## 🔥 Firebase Setup

Config (src/firebase/config.js)

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com"
};

### Firestore Collections

Collection          Purpose
users               User profiles
posts               Feed posts
stories             24hr stories
conversations       Messaging threads
notifications       All notifications
jobs                Job listings
companies           Company pages
reports             User and post reports
auditLogs           Admin action logs
drafts              Saved post drafts
rateLimits          Login rate limiting
loginActivity       Login history

### Firebase Services Required
- Authentication (Email/Password + Google)
- Firestore Database
- Realtime Database (for online status)

---

## ☁️ Cloudinary Setup

1. Create free account at cloudinary.com
2. Create an unsigned upload preset named connectpro
3. Update src/utils/cloudinary.js with your cloud name

const CLOUD_NAME = 'your_cloud_name';
const UPLOAD_PRESET = 'connectpro';

---

## 🌍 Deployment (Netlify)

1. Build for production
   npm run build

2. Drag the build/ folder to netlify.com

3. Add this file at public/_redirects
   /* /index.html 200

Live at: https://connect-pro-india.netlify.app

---

## 🔒 Admin Access

Admin panel is restricted to specific Firebase UIDs.
To add an admin, add their UID to the ADMIN_UIDS array in src/pages/AdminPage.jsx

const ADMIN_UIDS = [
  'YOUR_ADMIN_UID_HERE',
];

---

## 🛣 Routes

Route                Access        Page
/                    Public        Landing Page
/login               Public        Login
/register            Public        Register
/forgot-password     Public        Password Reset
/verify-email        Public        Email Verification
/terms               Public        Terms of Service
/privacy             Public        Privacy Policy
/home                Private       Feed
/profile/:uid        Private       Profile
/network             Private       Network
/jobs                Private       Jobs Board
/jobs/tracker        Private       Application Tracker
/messaging           Private       Messages
/notifications       Private       Notifications
/settings            Private       Settings
/companies           Private       Companies
/analytics           Private       Analytics
/admin               Admin only    Admin Panel

---

## 🧰 Tech Stack

Technology          Purpose
React 18            Frontend framework
React Router v6     Routing
Firebase Auth       Authentication
Firestore           Database
Firebase RTDB       Online status
Cloudinary          Image hosting
react-hot-toast     Notifications
date-fns            Date formatting
uuid                Unique IDs

---

## 📱 Mobile

ConnectPro is fully responsive with:
- Mobile bottom navigation bar
- Touch-friendly interactions
- Responsive grid layouts
- Optimized for small screens

A dedicated mobile app is coming soon.

---

## 🤝 Contributing

1. Fork the repo
2. Create your feature branch
   git checkout -b feature/AmazingFeature
3. Commit your changes
   git commit -m 'Add AmazingFeature'
4. Push to the branch
   git push origin feature/AmazingFeature
5. Open a Pull Request

---

## 📄 Legal

- Terms of Service available at /terms
- Privacy Policy available at /privacy
- GDPR compliant
- No ads
- No data selling
- Full data export available
- Account deletion available

---

## 📬 Contact

Live App: https://connect-pro-india.netlify.app

---

## ⭐ Star this repo if you found it helpful!