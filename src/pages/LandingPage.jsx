import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// ─── HOOKS ────────────────────────────────────────────────────────────────────
function useInView(threshold = 0.12) {
  const ref = useRef();
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVis(true); obs.disconnect(); }
    }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, vis];
}

function useCounter(target, active, ms = 2000) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    let t0;
    const tick = (ts) => {
      if (!t0) t0 = ts;
      const p = Math.min((ts - t0) / ms, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setN(Math.floor(ease * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [active, target, ms]);
  return n;
}

function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1000) return Math.floor(n / 1000) + 'K';
  return n;
}

// ─── REVIEWS DATA (100 reviews, no company/role mentions) ─────────────────────
const ALL_REVIEWS = [
  { id:1,  name:'Sarah Chen',    initials:'SC', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'ConnectPro completely changed how I approach networking. Found amazing opportunities within my first week!', time:'2 days ago', helpful:42 },
  { id:2,  name:'Marcus Johnson',initials:'MJ', bg:'#E6F4EA', c:'#057642', stars:5, text:'The messaging feature is so clean and fast. Love that I can create group chats with my team.', time:'3 days ago', helpful:38 },
  { id:3,  name:'Aisha Levi',    initials:'AL', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Analytics dashboard is incredibly insightful. I can see exactly who viewed my profile and when.', time:'1 week ago', helpful:31 },
  { id:4,  name:'James Wu',      initials:'JW', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The job tracker keeps all my applications organized. No more spreadsheets!', time:'1 week ago', helpful:27 },
  { id:5,  name:'Priya Rao',     initials:'PR', bg:'#E6F4EA', c:'#057642', stars:4, text:'Great platform overall. The connection suggestions are surprisingly accurate and relevant.', time:'2 weeks ago', helpful:19 },
  { id:6,  name:'Tom Kim',       initials:'TK', bg:'#FFF8E1', c:'#b45309', stars:5, text:'Security features are top notch. Got notified immediately when someone logged into my account from a new device.', time:'2 weeks ago', helpful:24 },
  { id:7,  name:'Emma Moore',    initials:'EM', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Finally a professional network that actually feels modern. The UI is gorgeous.', time:'3 weeks ago', helpful:33 },
  { id:8,  name:'Raj Singh',     initials:'RS', bg:'#EAF4FF', c:'#0A66C2', stars:4, text:'The poll feature in posts is super engaging. My posts get way more interaction now.', time:'3 weeks ago', helpful:15 },
  { id:9,  name:'Lily Tang',     initials:'LT', bg:'#E6F4EA', c:'#057642', stars:5, text:'Dark mode is perfect. I use ConnectPro late at night and it is so much easier on my eyes.', time:'1 month ago', helpful:28 },
  { id:10, name:'Alex Kim',      initials:'AK', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The profile strength meter helped me complete my profile step by step. Very motivating!', time:'1 month ago', helpful:22 },
  { id:11, name:'Nina Patel',    initials:'NP', bg:'#FDE8E8', c:'#CC1016', stars:5, text:'Best professional platform I have ever used. The video call integration is seamless.', time:'1 month ago', helpful:35 },
  { id:12, name:'David Chen',    initials:'DC', bg:'#EAF4FF', c:'#0A66C2', stars:4, text:'Love how easy it is to apply for jobs. One click and my profile is sent instantly.', time:'1 month ago', helpful:18 },
  { id:13, name:'Maya Williams', initials:'MW', bg:'#E6F4EA', c:'#057642', stars:5, text:'The stories feature is fun. It disappears after 24 hours which keeps things fresh and relevant.', time:'2 months ago', helpful:14 },
  { id:14, name:'Kai Johnson',   initials:'KJ', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Incredible that this is completely free. I expected to hit a paywall but never did.', time:'2 months ago', helpful:41 },
  { id:15, name:'Sofia Martinez',initials:'SM', bg:'#FFF8E1', c:'#b45309', stars:4, text:'The notification system is smart. It filters what is important and I never miss anything.', time:'2 months ago', helpful:16 },
  { id:16, name:'Ethan Brown',   initials:'EB', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'Got my first job offer through ConnectPro. The platform really works!', time:'2 months ago', helpful:55 },
  { id:17, name:'Ava Wilson',    initials:'AW', bg:'#E6F4EA', c:'#057642', stars:5, text:'The group messaging is perfect for coordinating with connections. So much better than email.', time:'2 months ago', helpful:23 },
  { id:18, name:'Liam Taylor',   initials:'LT', bg:'#EDE9FE', c:'#6D28D9', stars:3, text:'Good platform but the mobile experience could use some improvements. Desktop is excellent though.', time:'3 months ago', helpful:11 },
  { id:19, name:'Zoe Anderson',  initials:'ZA', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The hashtag system helps me discover relevant content in my field. Really well implemented.', time:'3 months ago', helpful:19 },
  { id:20, name:'Noah Davis',    initials:'ND', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'Profile views are so detailed. I can see trends and know when to post for maximum impact.', time:'3 months ago', helpful:30 },
  { id:21, name:'Chloe Lee',     initials:'CL', bg:'#E6F4EA', c:'#057642', stars:4, text:'The endorsement system for skills is great. My profile looks so much more credible now.', time:'3 months ago', helpful:17 },
  { id:22, name:'Mason Harris',  initials:'MH', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Post reactions beyond just likes are awesome. I use the insightful reaction all the time.', time:'4 months ago', helpful:25 },
  { id:23, name:'Isla Clark',    initials:'IC', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The bookmarking feature is something I did not know I needed. Now I save everything important.', time:'4 months ago', helpful:20 },
  { id:24, name:'Lucas Lewis',   initials:'LL', bg:'#EAF4FF', c:'#0A66C2', stars:4, text:'Search filters are very powerful. I can find exactly the right people by location and skills.', time:'4 months ago', helpful:13 },
  { id:25, name:'Mia Robinson',  initials:'MR', bg:'#E6F4EA', c:'#057642', stars:5, text:'The open to work feature got me three recruiter messages in the first day I enabled it!', time:'4 months ago', helpful:47 },
  { id:26, name:'Oliver Scott',  initials:'OS', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Companies section is so useful. I follow the organizations I am interested in and see all their updates.', time:'5 months ago', helpful:21 },
  { id:27, name:'Amelia Green',  initials:'AG', bg:'#FFF8E1', c:'#b45309', stars:3, text:'The app is good but loading time can sometimes be slow during peak hours. Overall worth using.', time:'5 months ago', helpful:8 },
  { id:28, name:'James White',   initials:'JW', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'Mutual connections feature helped me reach out to people through warm introductions. Game changer.', time:'5 months ago', helpful:32 },
  { id:29, name:'Isabella Hall', initials:'IH', bg:'#E6F4EA', c:'#057642', stars:5, text:'The account security is amazing. Session timeout and login activity log give me such peace of mind.', time:'5 months ago', helpful:26 },
  { id:30, name:'William Adams', initials:'WA', bg:'#EDE9FE', c:'#6D28D9', stars:4, text:'Really appreciate the transparency about data usage. GDPR compliance is handled so well.', time:'6 months ago', helpful:15 },
  { id:31, name:'Charlotte Young',initials:'CY',bg:'#FFF8E1', c:'#b45309', stars:5, text:'The experience and education sections of profiles are so detailed. Everything is in one place.', time:'6 months ago', helpful:18 },
  { id:32, name:'Benjamin King', initials:'BK', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'Video calling directly from messages is brilliant. I had five interviews this month through ConnectPro.', time:'6 months ago', helpful:39 },
  { id:33, name:'Ella Wright',   initials:'EW', bg:'#E6F4EA', c:'#057642', stars:4, text:'The post scheduling feature would be nice but the current posting experience is already great.', time:'6 months ago', helpful:12 },
  { id:34, name:'Henry Lopez',   initials:'HL', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Onboarding was super smooth. From sign up to fully completed profile in under 15 minutes.', time:'7 months ago', helpful:29 },
  { id:35, name:'Grace Hill',    initials:'GH', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The badges system is motivating. Having Top Voice next to my name really boosts credibility.', time:'7 months ago', helpful:22 },
  { id:36, name:'Sebastian Scott',initials:'SS',bg:'#EAF4FF', c:'#0A66C2', stars:4, text:'Comment threads on posts are well organized. Easy to follow conversations even with many replies.', time:'7 months ago', helpful:14 },
  { id:37, name:'Penelope Baker', initials:'PB', bg:'#E6F4EA', c:'#057642', stars:5, text:'The salary filter on jobs is really useful. Helps me target the right opportunities immediately.', time:'8 months ago', helpful:33 },
  { id:38, name:'Jackson Nelson', initials:'JN', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Following people without connecting is great. I can keep up with thought leaders in my field.', time:'8 months ago', helpful:19 },
  { id:39, name:'Layla Carter',  initials:'LC', bg:'#FFF8E1', c:'#b45309', stars:3, text:'Sometimes notifications are a bit overwhelming. Would love more granular controls but overall great.', time:'8 months ago', helpful:7 },
  { id:40, name:'Grayson Mitchell',initials:'GM',bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The data export feature is fantastic. I downloaded all my data in seconds. Very transparent platform.', time:'9 months ago', helpful:24 },
  { id:41, name:'Riley Perez',   initials:'RP', bg:'#E6F4EA', c:'#057642', stars:5, text:'Profile banner photos really make profiles pop. Mine has had so many more views since I added one.', time:'9 months ago', helpful:28 },
  { id:42, name:'Zoey Roberts',  initials:'ZR', bg:'#EDE9FE', c:'#6D28D9', stars:4, text:'The job application tracker is brilliant. I always know exactly where I stand with every application.', time:'9 months ago', helpful:21 },
  { id:43, name:'Jayden Turner', initials:'JT', bg:'#FFF8E1', c:'#b45309', stars:5, text:'ConnectPro is genuinely the best professional network I have ever joined. Highly recommend.', time:'10 months ago', helpful:45 },
  { id:44, name:'Addison Phillips',initials:'AP',bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The read receipts in messages are so helpful. I always know when someone has seen my message.', time:'10 months ago', helpful:17 },
  { id:45, name:'Elias Campbell',initials:'EC', bg:'#E6F4EA', c:'#057642', stars:4, text:'Great search functionality. Finding people by skills, location, and headline works really accurately.', time:'10 months ago', helpful:20 },
  { id:46, name:'Savannah Parker',initials:'SP',bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'The emoji reactions on messages are such a nice touch. Makes conversations feel more human.', time:'11 months ago', helpful:16 },
  { id:47, name:'Wyatt Evans',   initials:'WE', bg:'#FFF8E1', c:'#b45309', stars:5, text:'I built my entire professional presence on ConnectPro. The tools available are incredible for free.', time:'11 months ago', helpful:38 },
  { id:48, name:'Nora Edwards',  initials:'NE', bg:'#EAF4FF', c:'#0A66C2', stars:4, text:'Content feed algorithm shows me very relevant posts. I rarely see anything that is not interesting to me.', time:'11 months ago', helpful:23 },
  { id:49, name:'Colton Collins', initials:'CC',bg:'#E6F4EA', c:'#057642', stars:5, text:'The platform keeps improving. New features are added regularly and they are always genuinely useful.', time:'1 year ago', helpful:31 },
  { id:50, name:'Stella Stewart', initials:'SS',bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Never felt safer on a social platform. The security features are truly enterprise grade.', time:'1 year ago', helpful:27 },
  { id:51, name:'Tristan Sanchez',initials:'TS',bg:'#FFF8E1', c:'#b45309', stars:4, text:'Really appreciate the open to work feature. It is discreet and still very effective.', time:'1 year ago', helpful:19 },
  { id:52, name:'Violet Morris', initials:'VM', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The connection request message is a thoughtful touch. Personalized requests get so much better response rates.', time:'1 year ago', helpful:34 },
  { id:53, name:'Phoenix Rogers', initials:'PR',bg:'#E6F4EA', c:'#057642', stars:5, text:'Joined 6 months ago and already have 200 connections. The suggested people feature is so accurate.', time:'1 year ago', helpful:43 },
  { id:54, name:'Aurora Reed',   initials:'AR', bg:'#EDE9FE', c:'#6D28D9', stars:3, text:'Good platform but needs a dedicated mobile app. The mobile browser experience is decent but not perfect.', time:'1 year ago', helpful:9 },
  { id:55, name:'Silas Cook',    initials:'SC', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The profile strength meter kept me motivated to complete every section. Now I get so many more views.', time:'1 year ago', helpful:26 },
  { id:56, name:'Luna Morgan',   initials:'LM', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The suspicious login alert saved my account. Someone tried to log in from a different country and I was notified instantly.', time:'1 year ago', helpful:52 },
  { id:57, name:'River Bell',    initials:'RB', bg:'#E6F4EA', c:'#057642', stars:4, text:'Post analytics per post are really detailed. I can see exactly which content resonates with my network.', time:'1 year ago', helpful:18 },
  { id:58, name:'Sage Murphy',   initials:'SM', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'The education section formatting is perfect. Adding certifications and courses has never been easier.', time:'1 year ago', helpful:15 },
  { id:59, name:'Orion Bailey',  initials:'OB', bg:'#FFF8E1', c:'#b45309', stars:5, text:'I posted a job opening and had 50 applications within 48 hours. The reach on this platform is incredible.', time:'1 year ago', helpful:61 },
  { id:60, name:'Celeste Rivera', initials:'CR',bg:'#EAF4FF', c:'#0A66C2', stars:4, text:'The follow feature is brilliant. I can keep up with people without the commitment of connecting.', time:'1 year ago', helpful:22 },
  { id:61, name:'Atlas Cooper',  initials:'AC', bg:'#E6F4EA', c:'#057642', stars:5, text:'Tried many platforms before this. ConnectPro is the only one that actually delivered results for me.', time:'1 year ago', helpful:36 },
  { id:62, name:'Lyra Richardson',initials:'LR',bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'The theme customization in messages is such a fun personal touch. Love picking different colors for different chats.', time:'1 year ago', helpful:14 },
  { id:63, name:'Orion Cox',     initials:'OC', bg:'#FFF8E1', c:'#b45309', stars:4, text:'Very smooth sign up process. Was up and running with a complete profile in no time at all.', time:'1 year ago', helpful:11 },
  { id:64, name:'Nova Howard',   initials:'NH', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The activity status feature helps me know the best time to reach out to connections. Very thoughtful.', time:'1 year ago', helpful:29 },
  { id:65, name:'Blaze Ward',    initials:'BW', bg:'#E6F4EA', c:'#057642', stars:5, text:'ConnectPro has become my go-to professional tool. I open it every morning before anything else.', time:'1 year ago', helpful:44 },
  { id:66, name:'Zephyr Torres', initials:'ZT', bg:'#EDE9FE', c:'#6D28D9', stars:3, text:'The search could be a bit faster but the results are very accurate. Small trade off for the quality.', time:'1 year ago', helpful:6 },
  { id:67, name:'Iris Peterson', initials:'IP', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The spam detection is smart. Keeps my inbox clean and professional without me having to do anything.', time:'1 year ago', helpful:33 },
  { id:68, name:'Caspian Gray',  initials:'CG', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'Privacy settings are very granular. I can control exactly who sees what on my profile. Love this.', time:'1 year ago', helpful:25 },
  { id:69, name:'Seraphina James',initials:'SJ',bg:'#E6F4EA', c:'#057642', stars:5, text:'The notifications page is so well organized with filters. I can find exactly what I am looking for instantly.', time:'1 year ago', helpful:20 },
  { id:70, name:'Finn Watson',   initials:'FW', bg:'#EDE9FE', c:'#6D28D9', stars:4, text:'Job alerts based on my profile are very relevant. I get notified about the right opportunities.', time:'1 year ago', helpful:17 },
  { id:71, name:'Rowan Brooks',  initials:'RB', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The block feature works perfectly. Clean and simple to use when needed.', time:'1 year ago', helpful:13 },
  { id:72, name:'Indigo Kelly',  initials:'IK', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'I have referred five friends to ConnectPro and all of them are now active users. That says everything.', time:'1 year ago', helpful:48 },
  { id:73, name:'Caelum Sanders',initials:'CS', bg:'#E6F4EA', c:'#057642', helpful:21, stars:4, text:'The report feature is well designed. I reported a spam account and it was handled quickly.' , time:'1 year ago' },
  { id:74, name:'Lyric Price',   initials:'LP', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'Absolutely love this platform. It has completely replaced my old professional networking tools.', time:'1 year ago', helpful:37 },
  { id:75, name:'Remy Bennett',  initials:'RB', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The mutual connections display is so helpful when reaching out to new people. Breaks the ice instantly.', time:'1 year ago', helpful:24 },
  { id:76, name:'Ember Wood',    initials:'EW', bg:'#EAF4FF', c:'#0A66C2', stars:4, text:'Very reliable platform. I have never experienced any downtime in my year of using ConnectPro.', time:'1 year ago', helpful:16 },
  { id:77, name:'Soleil Barnes', initials:'SB', bg:'#E6F4EA', c:'#057642', stars:5, text:'The profile photo upload is so smooth. My photo looks crisp and professional on every device.', time:'1 year ago', helpful:12 },
  { id:78, name:'Cosmo Ross',    initials:'CR', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'I was skeptical about another professional network but ConnectPro genuinely surprised me. Highly recommend.', time:'1 year ago', helpful:40 },
  { id:79, name:'Lyanna Henderson',initials:'LH',bg:'#FFF8E1', c:'#b45309', stars:3, text:'Features are great but the app could use a bit more polish on the mobile side. Looking forward to the app.', time:'1 year ago', helpful:8 },
  { id:80, name:'Sterling Coleman',initials:'SC',bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The session timeout security feature gives me great confidence. Perfect for shared devices.', time:'1 year ago', helpful:19 },
  { id:81, name:'Clover Jenkins', initials:'CJ',bg:'#E6F4EA', c:'#057642', stars:5, text:'Stories feature is so creative for a professional platform. I use it to share quick updates daily.', time:'1 year ago', helpful:28 },
  { id:82, name:'Wilder Perry',  initials:'WP', bg:'#EDE9FE', c:'#6D28D9', stars:4, text:'The platform feels very alive and active. There is always fresh content in my feed every single time I check.', time:'1 year ago', helpful:23 },
  { id:83, name:'Tempest Powell', initials:'TP',bg:'#FFF8E1', c:'#b45309', stars:5, text:'Got hired through a connection I made on ConnectPro. The platform literally changed my life.', time:'1 year ago', helpful:67 },
  { id:84, name:'Vesper Long',   initials:'VL', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The company pages feature is brilliant. Great way to stay up to date with organizations I care about.', time:'1 year ago', helpful:22 },
  { id:85, name:'Zara Patterson', initials:'ZP',bg:'#E6F4EA', c:'#057642', stars:4, text:'Love that I can export my data. Full transparency about what ConnectPro stores is very reassuring.', time:'1 year ago', helpful:18 },
  { id:86, name:'Archer Hughes', initials:'AH', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'The connections section shows mutual connections which makes it so much easier to network strategically.', time:'1 year ago', helpful:31 },
  { id:87, name:'Fauna Flores',  initials:'FF', bg:'#FFF8E1', c:'#b45309', stars:5, text:'I post daily and the engagement I get is incredible. ConnectPro users are very active and genuine.', time:'1 year ago', helpful:26 },
  { id:88, name:'Hawk Washington',initials:'HW',bg:'#EAF4FF', c:'#0A66C2', stars:3, text:'Some features I expected are missing but what is there works really well. Good foundation platform.', time:'1 year ago', helpful:5 },
  { id:89, name:'Marina Butler', initials:'MB', bg:'#E6F4EA', c:'#057642', stars:5, text:'The verification badge system is smart. It really helps establish credibility on the platform.', time:'1 year ago', helpful:35 },
  { id:90, name:'Riven Simmons', initials:'RS', bg:'#EDE9FE', c:'#6D28D9', stars:5, text:'I love how ConnectPro respects my privacy. No ads, no data selling. Truly refreshing.', time:'1 year ago', helpful:49 },
  { id:91, name:'Calyx Foster',  initials:'CF', bg:'#FFF8E1', c:'#b45309', stars:4, text:'The keyboard shortcuts would be a nice addition but the platform is already very easy to navigate.', time:'1 year ago', helpful:10 },
  { id:92, name:'Dusk Gonzalez', initials:'DG', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'ConnectPro is the real deal. Everything works as advertised and the team keeps improving it.', time:'1 year ago', helpful:32 },
  { id:93, name:'Meadow Bryant', initials:'MB', bg:'#E6F4EA', c:'#057642', stars:5, text:'The skill endorsements really add credibility to my profile. It is now so much stronger than before.', time:'1 year ago', helpful:21 },
  { id:94, name:'Flint Alexander',initials:'FA',bg:'#EDE9FE', c:'#6D28D9', stars:4, text:'Really well thought out platform. Everything has a logical place and nothing feels cluttered or confusing.', time:'1 year ago', helpful:27 },
  { id:95, name:'Wren Russell',  initials:'WR', bg:'#FFF8E1', c:'#b45309', stars:5, text:'The instant job application is the best feature. Applied to 20 jobs this week in less than an hour.', time:'1 year ago', helpful:58 },
  { id:96, name:'Cypress Griffin',initials:'CG',bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'The profile view analytics show me interesting patterns about when people visit my profile. Very useful insights.', time:'1 year ago', helpful:24 },
  { id:97, name:'Sable Diaz',    initials:'SD', bg:'#E6F4EA', c:'#057642', stars:5, text:'ConnectPro is exactly what the professional networking space needed. Fresh, modern, and actually works.', time:'1 year ago', helpful:43 },
  { id:98, name:'Juniper Hayes', initials:'JH', bg:'#EDE9FE', c:'#6D28D9', stars:4, text:'Really appreciate how fast the team responds to feedback. The platform gets better every week.', time:'1 year ago', helpful:30 },
  { id:99, name:'Solstice Myers', initials:'SM',bg:'#FFF8E1', c:'#b45309', stars:5, text:'Changed my approach to professional networking completely. The tools here are genuinely powerful.', time:'1 year ago', helpful:36 },
  { id:100,name:'Zenith Ford',   initials:'ZF', bg:'#EAF4FF', c:'#0A66C2', stars:5, text:'100 percent would recommend to anyone building their professional presence online. Simply the best.', time:'1 year ago', helpful:50 },
];

// ─── MINI SCREENS ─────────────────────────────────────────────────────────────
function FeedScreen({ compact }) {
  const [liked, setLiked] = useState({});
  const [saved, setSaved] = useState({});
  const posts = [
    { id:0, av:'SC', avBg:'#EAF4FF', avC:'#0A66C2', name:'Sarah Chen', sub:'2 hours ago', text:'Thrilled to share some exciting news! 🎉 Grateful for everyone who supported my journey. The connections I made here made all the difference.', tags:['#Career','#Networking'] },
    { id:1, av:'MJ', avBg:'#E6F4EA', avC:'#057642', name:'Marcus Johnson', sub:'5 hours ago', text:'AI-assisted code review saved our team 8 hrs/week. Here are the 5 tools we integrated into our workflow this quarter...', img:'🤖', tags:['#AI','#Productivity'] },
    { id:2, av:'AL', avBg:'#EDE9FE', avC:'#6D28D9', name:'Aisha Levi', sub:'1 day ago', isPoll:true, text:'Remote or in-office for 2026?', tags:['#WorkLife'] },
  ];
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:6, height:'100%', overflow:'hidden' }}>
      {posts.map(p => (
        <div key={p.id} style={{ background:'white', borderRadius:8, border:'1px solid #EDEDED', overflow:'hidden', flexShrink:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:7, padding:'9px 10px 5px' }}>
            <div style={{ width:compact?28:32, height:compact?28:32, borderRadius:'50%', background:p.avBg, color:p.avC, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:11, flexShrink:0 }}>{p.av}</div>
            <div style={{ flex:1 }}><div style={{ fontSize:10, fontWeight:700 }}>{p.name}</div><div style={{ fontSize:9, color:'#aaa' }}>{p.sub}</div></div>
            <button onClick={() => setSaved(s => ({...s,[p.id]:!s[p.id]}))} style={{ background:'none', border:'none', cursor:'pointer', fontSize:12, color:saved[p.id]?'#0A66C2':'#aaa' }}>🔖</button>
          </div>
          <div style={{ padding:'0 10px 6px', fontSize:10, lineHeight:1.5, color:'#444' }}>{p.text}</div>
          {p.tags && <div style={{ padding:'0 10px 6px', display:'flex', gap:4 }}>{p.tags.map(t => <span key={t} style={{ fontSize:9, color:'#0A66C2', fontWeight:600 }}>{t}</span>)}</div>}
          {p.img && <div style={{ height:compact?50:60, display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, background:'#F8F8F8' }}>{p.img}</div>}
          {p.isPoll && (
            <div style={{ margin:'0 10px 6px' }}>
              {[['🏠 Fully Remote',58],['🏢 Hybrid',32],['💼 In-Office',10]].map(([opt,pct]) => (
                <div key={opt} style={{ position:'relative', marginBottom:3, borderRadius:4, overflow:'hidden', height:20, display:'flex', alignItems:'center', padding:'0 8px', fontSize:9, fontWeight:600, cursor:'pointer' }}>
                  <div style={{ position:'absolute', left:0, top:0, bottom:0, width:`${pct}%`, background:'#EAF4FF' }} />
                  <span style={{ position:'relative', zIndex:1 }}>{opt}</span>
                  <span style={{ position:'absolute', right:8, color:'#0A66C2', fontWeight:700, fontSize:9 }}>{pct}%</span>
                </div>
              ))}
            </div>
          )}
          <div style={{ display:'flex', borderTop:'1px solid #F0EFEC' }}>
            {['👍 Like','💬 Comment','🔗 Share'].map(a => (
              <button key={a} onClick={() => a.includes('Like') && setLiked(l => ({...l,[p.id]:!l[p.id]}))}
                style={{ flex:1, padding:5, fontSize:9, color:a.includes('Like')&&liked[p.id]?'#0A66C2':'#777', fontWeight:a.includes('Like')&&liked[p.id]?700:400, background:'none', border:'none', cursor:'pointer', fontFamily:'inherit', textAlign:'center' }}>{a}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function NetworkScreen() {
  const [conn, setConn] = useState({});
  const [tab, setTab] = useState('suggestions');
  const people = [
    { i:'JW', bg:'#EAF4FF', c:'#0A66C2', name:'James Wu', mutual:12 },
    { i:'PR', bg:'#E6F4EA', c:'#057642', name:'Priya Rao', mutual:8 },
    { i:'TK', bg:'#FFF8E1', c:'#b45309', name:'Tom Kim', mutual:5 },
    { i:'EM', bg:'#EDE9FE', c:'#6D28D9', name:'Emma Moore', mutual:15 },
    { i:'RS', bg:'#EAF4FF', c:'#0A66C2', name:'Raj Singh', mutual:3 },
    { i:'LT', bg:'#E6F4EA', c:'#057642', name:'Lily Tang', mutual:7 },
  ];
  return (
    <div style={{ height:'100%', overflow:'hidden', display:'flex', flexDirection:'column', gap:8 }}>
      <div style={{ display:'flex', gap:4, background:'#F3F2EF', borderRadius:8, padding:3, flexShrink:0 }}>
        {['suggestions','requests','following'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ flex:1, padding:'5px', borderRadius:6, fontSize:9, fontWeight:600, cursor:'pointer', textAlign:'center', color:tab===t?'#191919':'#999', background:tab===t?'white':'none', border:'none', fontFamily:'inherit', textTransform:'capitalize' }}>{t}</button>
        ))}
      </div>
      <div style={{ fontSize:10, fontWeight:700, color:'#191919' }}>
        {tab==='suggestions'?'People you may know':tab==='requests'?'Pending requests':'People you follow'}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, overflowY:'auto' }}>
        {people.map((u,i) => (
          <div key={i} style={{ background:'white', borderRadius:10, border:'1px solid #EDEDED', overflow:'hidden' }}>
            <div style={{ height:32, background:'linear-gradient(135deg,#0A66C2,#004182)' }} />
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', padding:'0 8px 8px' }}>
              <div style={{ width:32, height:32, borderRadius:'50%', border:'2px solid white', marginTop:-16, background:u.bg, color:u.c, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700 }}>{u.i}</div>
              <div style={{ fontSize:10, fontWeight:700, textAlign:'center', marginTop:3 }}>{u.name}</div>
              <div style={{ fontSize:8, color:'#aaa', marginTop:1 }}>{u.mutual} mutual</div>
              <button onClick={() => setConn(c => ({...c,[i]:!c[i]}))}
                style={{ marginTop:6, padding:'4px 0', borderRadius:99, border:`1.5px solid ${conn[i]?'#ccc':'#0A66C2'}`, color:conn[i]?'#888':'#0A66C2', background:conn[i]?'#F3F2EF':'transparent', fontSize:9, fontWeight:600, cursor:'pointer', width:'100%', fontFamily:'inherit' }}>
                {conn[i]?'✓ Connected':'+ Connect'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function JobsScreen() {
  const [sel, setSel] = useState(0);
  const [applied, setApplied] = useState({});
  const [saved, setSaved] = useState({});
  const [filter, setFilter] = useState('All');
  const jobs = [
    { emoji:'🎨', title:'Senior Designer', loc:'Remote', salary:'$140–180K', type:'Full-time', easy:true },
    { emoji:'💳', title:'Product Manager', loc:'Hybrid', salary:'$160–200K', type:'Full-time', easy:true },
    { emoji:'✈️', title:'Frontend Dev', loc:'On-site', salary:'$130–170K', type:'Contract', easy:false },
    { emoji:'🔵', title:'Data Scientist', loc:'Remote', salary:'$150–190K', type:'Full-time', easy:true },
  ];
  const filters = ['All','Remote','Hybrid','On-site'];
  const filtered = filter==='All'?jobs:jobs.filter(j=>j.loc===filter);
  const j = filtered[Math.min(sel,filtered.length-1)] || filtered[0];
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:8, height:'100%', overflow:'hidden' }}>
      <div style={{ display:'flex', gap:4, flexShrink:0 }}>
        {filters.map(f => (
          <button key={f} onClick={() => { setFilter(f); setSel(0); }} style={{ padding:'4px 10px', borderRadius:99, fontSize:9, fontWeight:600, border:`1px solid ${filter===f?'#0A66C2':'#EDEDED'}`, background:filter===f?'#EAF4FF':'white', color:filter===f?'#0A66C2':'#777', cursor:'pointer', fontFamily:'inherit' }}>{f}</button>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1.3fr', gap:10, flex:1, overflow:'hidden' }}>
        <div style={{ background:'white', borderRadius:10, border:'1px solid #EDEDED', overflow:'hidden', display:'flex', flexDirection:'column' }}>
          {filtered.map((jb,i) => (
            <div key={i} onClick={() => setSel(i)} style={{ display:'flex', gap:8, alignItems:'center', padding:'8px 10px', borderBottom:'1px solid #F8F8F8', cursor:'pointer', borderLeft:`2px solid ${sel===i?'#0A66C2':'transparent'}`, background:sel===i?'#EAF4FF':'white' }}>
              <div style={{ width:26, height:26, border:'1px solid #EDEDED', borderRadius:5, display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, flexShrink:0 }}>{jb.emoji}</div>
              <div style={{ flex:1, overflow:'hidden' }}>
                <div style={{ fontSize:10, fontWeight:700, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{jb.title}</div>
                <div style={{ fontSize:8, color:'#aaa' }}>{jb.loc} · {jb.type}</div>
              </div>
              <button onClick={e => { e.stopPropagation(); setSaved(s => ({...s,[i]:!s[i]})); }} style={{ background:'none', border:'none', cursor:'pointer', fontSize:10, color:saved[i]?'#0A66C2':'#ccc' }}>🔖</button>
            </div>
          ))}
        </div>
        {j && (
          <div style={{ background:'white', borderRadius:10, border:'1px solid #EDEDED', padding:12, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            <div style={{ fontSize:20, marginBottom:6 }}>{j.emoji}</div>
            <div style={{ fontSize:13, fontWeight:800 }}>{j.title}</div>
            <div style={{ display:'flex', gap:4, marginTop:6, flexWrap:'wrap' }}>
              {[j.loc, j.salary, j.type].map(t => <span key={t} style={{ padding:'2px 7px', borderRadius:99, background:'#EAF4FF', color:'#0A66C2', fontSize:8, fontWeight:600 }}>{t}</span>)}
            </div>
            {j.easy && <div style={{ fontSize:9, color:'#057642', fontWeight:600, marginTop:6 }}>⚡ Easy Apply Available</div>}
            <div style={{ fontSize:9, color:'#888', marginTop:8, lineHeight:1.6, flex:1 }}>We are looking for a talented professional to join our world-class team and help shape what comes next in our industry.</div>
            <button onClick={() => setApplied(a => ({...a,[sel]:!a[sel]}))}
              style={{ marginTop:8, padding:'8px', borderRadius:99, background:applied[sel]?'#E6F4EA':'#0A66C2', color:applied[sel]?'#057642':'white', border:'none', fontSize:10, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
              {applied[sel]?'✓ Applied!':'⚡ Easy Apply'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function MessagesScreen() {
  const [msgs, setMsgs] = useState([
    { me:false, t:'Hey! I saw your profile — your work is really impressive 👏' },
    { me:true,  t:'Thank you so much, means a lot!' },
    { me:false, t:'Would you be open to a quick chat about an opportunity?' },
    { me:true,  t:'Absolutely, I\'d love to hear more.' },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef();
  const send = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setMsgs(m => [...m, { me:true, t:input.trim() }]);
    setInput('');
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMsgs(m => [...m, { me:false, t:'Great, I\'ll send over the details shortly! Looking forward to chatting more.' }]);
    }, 1200);
  };
  useEffect(() => { bottomRef.current?.scrollIntoView({ block:'nearest' }); }, [msgs, typing]);
  const convs = [
    { i:'JD', name:'Jane Doe',  last:'Would you be open...', unread:true, online:true },
    { i:'MK', name:'Mike K.',   last:'Thanks!',              unread:false, online:false },
    { i:'AK', name:'Alex Kim',  last:'Sounds great!',        unread:false, online:true },
  ];
  return (
    <div style={{ display:'grid', gridTemplateColumns:'120px 1fr', gap:8, height:'100%', overflow:'hidden' }}>
      <div style={{ background:'white', borderRadius:10, border:'1px solid #EDEDED', overflow:'hidden', display:'flex', flexDirection:'column' }}>
        <div style={{ padding:'7px 10px', fontSize:10, fontWeight:700, borderBottom:'1px solid #F0EFEC' }}>Messaging</div>
        {convs.map((c,i) => (
          <div key={i} style={{ display:'flex', gap:5, alignItems:'center', padding:'7px 8px', background:i===0?'#EAF4FF':'white', borderLeft:`2px solid ${i===0?'#0A66C2':'transparent'}`, cursor:'pointer' }}>
            <div style={{ position:'relative', flexShrink:0 }}>
              <div style={{ width:24, height:24, borderRadius:'50%', background:'#EAF4FF', color:'#0A66C2', display:'flex', alignItems:'center', justifyContent:'center', fontSize:8, fontWeight:700 }}>{c.i}</div>
              {c.online && <div style={{ position:'absolute', bottom:0, right:0, width:6, height:6, borderRadius:'50%', background:'#22c55e', border:'1.5px solid white' }} />}
            </div>
            <div style={{ overflow:'hidden', flex:1 }}>
              <div style={{ fontSize:9, fontWeight:c.unread?700:500, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{c.name}</div>
              <div style={{ fontSize:8, color:'#aaa', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{c.last}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ background:'white', borderRadius:10, border:'1px solid #EDEDED', display:'flex', flexDirection:'column', overflow:'hidden' }}>
        <div style={{ padding:'8px 10px', borderBottom:'1px solid #F0EFEC', display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
          <div style={{ width:22, height:22, borderRadius:'50%', background:'#EAF4FF', color:'#0A66C2', display:'flex', alignItems:'center', justifyContent:'center', fontSize:8, fontWeight:700 }}>JD</div>
          <div style={{ fontSize:10, fontWeight:700, flex:1 }}>Jane Doe</div>
          <div style={{ fontSize:8, color:'#22c55e', fontWeight:600 }}>● Online</div>
        </div>
        <div style={{ flex:1, padding:'8px 10px', display:'flex', flexDirection:'column', gap:6, overflowY:'auto' }}>
          {msgs.map((m,i) => (
            <div key={i} style={{ display:'flex', justifyContent:m.me?'flex-end':'flex-start' }}>
              <div style={{ maxWidth:'80%', padding:'6px 10px', borderRadius:m.me?'10px 10px 2px 10px':'10px 10px 10px 2px', background:m.me?'#0A66C2':'#F3F2EF', color:m.me?'white':'#191919', fontSize:9, lineHeight:1.5 }}>{m.t}</div>
            </div>
          ))}
          {typing && (
            <div style={{ display:'flex', justifyContent:'flex-start' }}>
              <div style={{ padding:'6px 12px', borderRadius:'10px 10px 10px 2px', background:'#F3F2EF', fontSize:9 }}>
                <span style={{ display:'inline-block', animation:'typingDot 1.2s infinite' }}>●</span>{' '}
                <span style={{ display:'inline-block', animation:'typingDot 1.2s infinite .2s' }}>●</span>{' '}
                <span style={{ display:'inline-block', animation:'typingDot 1.2s infinite .4s' }}>●</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={send} style={{ padding:'6px 8px', borderTop:'1px solid #F0EFEC', display:'flex', gap:5, flexShrink:0 }}>
          <input value={input} onChange={e => setInput(e.target.value)} placeholder="Type a message…"
            style={{ flex:1, border:'1px solid #EDEDED', borderRadius:99, padding:'4px 8px', fontSize:9, fontFamily:'inherit', background:'#F8F8F8', outline:'none' }} />
          <button type="submit" style={{ background:'#0A66C2', color:'white', border:'none', borderRadius:99, padding:'4px 10px', fontSize:9, fontWeight:600, cursor:'pointer', fontFamily:'inherit' }}>Send</button>
        </form>
      </div>
    </div>
  );
}

function AnalyticsScreen() {
  const [period, setPeriod] = useState('7d');
  const bars = { '7d':[45,62,38,80,55,70,95], '30d':[60,45,80,55,90,70,85,65,75,55,88,92,70,60,80,50,75,85,65,90,70,80,55,95,85,72,68,78,88,92], '90d':[70,75,80,85,90,88,82,78,85,92,88,80,75,70,68,72,78,82,88,92,90,85,80,76,72,68,74,80,86,92] };
  const bData = bars[period].slice(-14);
  return (
    <div style={{ height:'100%', overflow:'hidden', display:'flex', flexDirection:'column', gap:8 }}>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:6, flexShrink:0 }}>
        {[{ label:'Profile Views', value:'1,284', change:'+12%' },{ label:'Post Reach', value:'5.2K', change:'+24%' },{ label:'Connections', value:'342', change:'+8%' }].map((s,i) => (
          <div key={i} style={{ background:'white', borderRadius:8, border:'1px solid #EDEDED', padding:'8px 10px' }}>
            <div style={{ fontSize:9, color:'#aaa', marginBottom:3 }}>{s.label}</div>
            <div style={{ fontSize:14, fontWeight:800 }}>{s.value}</div>
            <div style={{ fontSize:9, color:'#057642', fontWeight:600 }}>{s.change}</div>
          </div>
        ))}
      </div>
      <div style={{ background:'white', borderRadius:8, border:'1px solid #EDEDED', padding:10, flex:1, display:'flex', flexDirection:'column' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10, flexShrink:0 }}>
          <div style={{ fontSize:10, fontWeight:700 }}>Profile Views</div>
          <div style={{ display:'flex', gap:3 }}>
            {['7d','30d','90d'].map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={{ padding:'2px 6px', borderRadius:4, fontSize:8, fontWeight:600, border:`1px solid ${period===p?'#0A66C2':'#EDEDED'}`, background:period===p?'#EAF4FF':'white', color:period===p?'#0A66C2':'#999', cursor:'pointer', fontFamily:'inherit' }}>{p}</button>
            ))}
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'flex-end', gap:4, flex:1 }}>
          {bData.map((h,i) => (
            <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:2, height:'100%', justifyContent:'flex-end' }}>
              <div style={{ width:'100%', height:`${h}%`, background:i===bData.length-1?'#0A66C2':'#EAF4FF', borderRadius:'3px 3px 0 0', transition:'height .5s', minHeight:4 }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HeroMockup() {
  const [screen, setScreen] = useState(0);
  const [prev, setPrev] = useState(null);
  const SCREENS = ['Feed','Network','Jobs','Messages','Analytics'];
  const ICONS = ['🏠','👥','💼','💬','📊'];
  useEffect(() => {
    const t = setInterval(() => {
      setScreen(s => { setPrev(s); return (s+1)%5; });
    }, 4000);
    return () => clearInterval(t);
  }, []);
  const goTo = (i) => { setPrev(screen); setScreen(i); };
  const renderScreen = (s) => {
    switch(s) {
      case 0: return <FeedScreen compact />;
      case 1: return <NetworkScreen />;
      case 2: return <JobsScreen />;
      case 3: return <MessagesScreen />;
      case 4: return <AnalyticsScreen />;
      default: return null;
    }
  };
  return (
    <div style={{ position:'relative' }}>
      <div style={{ position:'absolute', zIndex:10, background:'white', borderRadius:12, boxShadow:'0 4px 16px rgba(0,0,0,0.10)', padding:'8px 12px', display:'flex', alignItems:'center', gap:8, fontSize:12, fontWeight:600, border:'1px solid #E0DFDC', whiteSpace:'nowrap', top:-16, right:0, animation:'floatCard 3s ease-in-out infinite' }}>
        <div style={{ width:26, height:26, borderRadius:'50%', background:'#EAF4FF', color:'#0A66C2', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:9 }}>SC</div>
        <div><div style={{ fontSize:10, fontWeight:700 }}>Sarah accepted your request</div><div style={{ fontSize:9, color:'#aaa' }}>Just now</div></div>
      </div>
      <div style={{ position:'absolute', zIndex:10, background:'white', borderRadius:12, boxShadow:'0 4px 16px rgba(0,0,0,0.10)', padding:'8px 12px', display:'flex', alignItems:'center', gap:8, fontSize:12, fontWeight:600, border:'1px solid #E0DFDC', whiteSpace:'nowrap', bottom:48, left:-8, animation:'floatCard 3s ease-in-out infinite', animationDelay:'1.5s' }}>
        <span>💼</span><span style={{ color:'#0A66C2', fontWeight:700, fontSize:11 }}>3 new job matches</span>
      </div>
      <div style={{ background:'white', borderRadius:16, boxShadow:'0 28px 80px rgba(0,0,0,.18),0 0 0 1px rgba(0,0,0,.05)', overflow:'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', gap:7, padding:'10px 14px', background:'#F2F2F2', borderBottom:'1px solid #E6E6E6' }}>
          {['#FF5F56','#FFBD2E','#27C93F'].map(c => <div key={c} style={{ width:11, height:11, borderRadius:'50%', background:c }} />)}
          <div style={{ flex:1, margin:'0 10px', background:'white', border:'1px solid #E6E6E6', borderRadius:6, padding:'3px 10px', fontSize:10, color:'#aaa', textAlign:'center', fontFamily:'monospace' }}>connectpro.app</div>
        </div>
        <div style={{ height:36, background:'white', borderBottom:'1px solid #EDEDED', display:'flex', alignItems:'center', padding:'0 10px', gap:6 }}>
          <div style={{ width:20, height:20, background:'#0A66C2', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontSize:7, fontWeight:800, flexShrink:0 }}>CP</div>
          <div style={{ flex:1, maxWidth:100, height:20, background:'#F3F2EF', borderRadius:10, display:'flex', alignItems:'center', padding:'0 7px', fontSize:8, color:'#aaa' }}>🔍 Search...</div>
          <div style={{ marginLeft:'auto', display:'flex', gap:1 }}>
            {ICONS.map((icon,i) => (
              <div key={i} onClick={() => goTo(i)} style={{ width:26, height:26, borderRadius:5, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, cursor:'pointer', color:screen===i?'#0A66C2':'#aaa', borderBottom:screen===i?'2px solid #0A66C2':'none' }}>{icon}</div>
            ))}
          </div>
        </div>
        <div style={{ height:360, overflow:'hidden', position:'relative', background:'#F3F2EF' }}>
          {[0,1,2,3,4].map(s => (
            <div key={s} style={{ position:'absolute', inset:0, transition:'opacity .35s ease,transform .35s ease', padding:8, display:'flex', flexDirection:'column', gap:6, overflow:'hidden', opacity:screen===s?1:0, transform:screen===s?'translateX(0)':s===prev?'translateX(-20px)':'translateX(20px)', pointerEvents:screen===s?'all':'none' }}>
              {renderScreen(s)}
            </div>
          ))}
        </div>
        <div style={{ display:'flex', padding:'6px 8px', gap:3, background:'#F8F8F8', borderTop:'1px solid #EDEDED' }}>
          {SCREENS.map((n,i) => (
            <button key={n} onClick={() => goTo(i)} style={{ flex:1, padding:'5px 2px', borderRadius:6, fontSize:9, fontWeight:600, cursor:'pointer', textAlign:'center', color:screen===i?'white':'#999', background:screen===i?'#0A66C2':'none', border:'none', fontFamily:'inherit', transition:'all .15s' }}>{n}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── REVIEWS SECTION ──────────────────────────────────────────────────────────
function ReviewsSection() {
  const [ref, vis] = useInView();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('helpful');
  const [page, setPage] = useState(1);
  const [helpfulClicked, setHelpfulClicked] = useState({});
  const PER_PAGE = 12;

  const avgRating = (ALL_REVIEWS.reduce((a,r) => a+r.stars, 0) / ALL_REVIEWS.length).toFixed(1);
  const ratingCounts = [5,4,3,2,1].map(s => ({ stars:s, count:ALL_REVIEWS.filter(r => r.stars===s).length }));

  const filtered = ALL_REVIEWS
    .filter(r => filter==='all' || r.stars===parseInt(filter))
    .filter(r => !search || r.text.toLowerCase().includes(search.toLowerCase()) || r.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b) => sort==='helpful' ? b.helpful-a.helpful : sort==='newest' ? b.id-a.id : a.id-b.id);

  const paginated = filtered.slice(0, page*PER_PAGE);
  const hasMore = paginated.length < filtered.length;

  return (
    <section id="reviews" style={{ padding:'80px clamp(16px,5vw,80px)', background:'white' }}>
      <div style={{ maxWidth:1200, margin:'0 auto' }}>
        <div ref={ref} style={{ textAlign:'center', opacity:vis?1:0, transform:vis?'none':'translateY(24px)', transition:'all .5s' }}>
          <div style={{ display:'inline-block', padding:'5px 14px', borderRadius:99, background:'#EAF4FF', color:'#0A66C2', fontSize:12, fontWeight:700, letterSpacing:.5, textTransform:'uppercase', marginBottom:14 }}>Reviews</div>
          <h2 style={{ fontSize:'clamp(28px,4vw,46px)', fontWeight:800, lineHeight:1.1, letterSpacing:-1.5 }}>What our members say</h2>
          <p style={{ fontSize:17, color:'#555', lineHeight:1.7, maxWidth:560, margin:'12px auto 0' }}>Real reviews from {ALL_REVIEWS.length} members. No filtering, no editing.</p>
        </div>

        {/* Rating Summary */}
        <div style={{ display:'grid', gridTemplateColumns:'auto 1fr', gap:48, alignItems:'center', margin:'48px 0 32px', padding:32, background:'#F8F7F5', borderRadius:20 }}>
          <div style={{ textAlign:'center' }}>
            <div style={{ fontSize:72, fontWeight:800, lineHeight:1, letterSpacing:-3 }}>{avgRating}</div>
            <div style={{ display:'flex', gap:3, justifyContent:'center', margin:'8px 0' }}>
              {[1,2,3,4,5].map(s => <span key={s} style={{ fontSize:24, color:s<=Math.round(avgRating)?'#E7A33E':'#ddd' }}>★</span>)}
            </div>
            <div style={{ fontSize:14, color:'#999', fontWeight:500 }}>Based on {ALL_REVIEWS.length} reviews</div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {ratingCounts.map(({ stars, count }) => (
              <div key={stars} style={{ display:'flex', alignItems:'center', gap:12 }}>
                <div style={{ display:'flex', gap:2, width:80, flexShrink:0 }}>
                  {[1,2,3,4,5].map(s => <span key={s} style={{ fontSize:11, color:s<=stars?'#E7A33E':'#ddd' }}>★</span>)}
                </div>
                <div style={{ flex:1, height:8, background:'#EDEDED', borderRadius:4, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${(count/ALL_REVIEWS.length)*100}%`, background:'#E7A33E', borderRadius:4, transition:'width 1s ease' }} />
                </div>
                <div style={{ fontSize:13, color:'#555', width:40, textAlign:'right', flexShrink:0 }}>{count}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div style={{ display:'flex', gap:12, marginBottom:24, flexWrap:'wrap', alignItems:'center' }}>
          <div style={{ flex:1, minWidth:200, position:'relative' }}>
            <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#aaa', fontSize:14 }}>🔍</span>
            <input placeholder="Search reviews..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              style={{ width:'100%', padding:'10px 12px 10px 36px', border:'1.5px solid #E0DFDC', borderRadius:99, fontSize:14, fontFamily:'Plus Jakarta Sans,sans-serif', outline:'none', background:'white' }}
              onFocus={e => e.target.style.borderColor='#0A66C2'}
              onBlur={e => e.target.style.borderColor='#E0DFDC'} />
          </div>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            <button onClick={() => { setFilter('all'); setPage(1); }} style={{ padding:'8px 16px', borderRadius:99, fontSize:13, fontWeight:600, border:`1.5px solid ${filter==='all'?'#0A66C2':'#E0DFDC'}`, background:filter==='all'?'#EAF4FF':'white', color:filter==='all'?'#0A66C2':'#555', cursor:'pointer', fontFamily:'inherit' }}>All Stars</button>
            {[5,4,3,2,1].map(s => (
              <button key={s} onClick={() => { setFilter(String(s)); setPage(1); }} style={{ padding:'8px 16px', borderRadius:99, fontSize:13, fontWeight:600, border:`1.5px solid ${filter===String(s)?'#0A66C2':'#E0DFDC'}`, background:filter===String(s)?'#EAF4FF':'white', color:filter===String(s)?'#0A66C2':'#555', cursor:'pointer', fontFamily:'inherit' }}>
                {'★'.repeat(s)}
              </button>
            ))}
          </div>
          <select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}
            style={{ padding:'8px 16px', borderRadius:99, fontSize:13, fontWeight:600, border:'1.5px solid #E0DFDC', background:'white', color:'#555', cursor:'pointer', fontFamily:'inherit', outline:'none' }}>
            <option value="helpful">Most Helpful</option>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        {/* Results count */}
        <div style={{ fontSize:14, color:'#999', marginBottom:20 }}>
          Showing {Math.min(paginated.length, filtered.length)} of {filtered.length} reviews
          {search && <span> for "<strong style={{ color:'#191919' }}>{search}</strong>"</span>}
        </div>

        {/* Reviews Grid */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }}>
          {paginated.map((r, i) => (
            <div key={r.id} style={{ background:'#F8F7F5', borderRadius:16, border:'1px solid #E0DFDC', padding:24, transition:'all .2s', opacity:vis?1:0, transform:vis?'none':'translateY(20px)', animationDelay:`${i*30}ms` }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow='0 4px 16px rgba(0,0,0,.10)'; e.currentTarget.style.transform='translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow='none'; e.currentTarget.style.transform='none'; }}>
              <div style={{ display:'flex', gap:3, marginBottom:12 }}>
                {[1,2,3,4,5].map(s => <span key={s} style={{ fontSize:13, color:s<=r.stars?'#E7A33E':'#ddd' }}>★</span>)}
              </div>
              <p style={{ fontSize:14, lineHeight:1.7, color:'#444', marginBottom:16, minHeight:60 }}>{r.text}</p>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <div style={{ width:36, height:36, borderRadius:'50%', background:r.bg, color:r.c, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:12, flexShrink:0 }}>{r.initials}</div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:700 }}>{r.name}</div>
                    <div style={{ fontSize:11, color:'#999' }}>{r.time}</div>
                  </div>
                </div>
                <button onClick={() => setHelpfulClicked(h => ({ ...h, [r.id]: !h[r.id] }))}
                  style={{ display:'flex', alignItems:'center', gap:4, padding:'5px 10px', borderRadius:99, border:`1px solid ${helpfulClicked[r.id]?'#0A66C2':'#E0DFDC'}`, background:helpfulClicked[r.id]?'#EAF4FF':'white', color:helpfulClicked[r.id]?'#0A66C2':'#999', fontSize:11, fontWeight:600, cursor:'pointer', fontFamily:'inherit', transition:'all .15s', flexShrink:0 }}>
                  👍 {r.helpful + (helpfulClicked[r.id]?1:0)}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Load more */}
        {hasMore && (
          <div style={{ textAlign:'center', marginTop:32 }}>
            <button onClick={() => setPage(p => p+1)}
              style={{ padding:'14px 32px', borderRadius:99, fontSize:15, fontWeight:700, background:'white', color:'#0A66C2', border:'2px solid #0A66C2', cursor:'pointer', fontFamily:'inherit', transition:'all .2s' }}
              onMouseEnter={e => { e.currentTarget.style.background='#EAF4FF'; }}
              onMouseLeave={e => { e.currentTarget.style.background='white'; }}>
              Load More Reviews ({filtered.length - paginated.length} remaining)
            </button>
          </div>
        )}
        {!hasMore && filtered.length > 0 && (
          <div style={{ textAlign:'center', marginTop:24, fontSize:14, color:'#999' }}>
            ✓ All {filtered.length} reviews shown
          </div>
        )}
        {filtered.length === 0 && (
          <div style={{ textAlign:'center', padding:'60px 20px', color:'#999' }}>
            <div style={{ fontSize:48, marginBottom:16 }}>🔍</div>
            <div style={{ fontWeight:600, fontSize:16, color:'#191919', marginBottom:8 }}>No reviews found</div>
            <div>Try a different search term or filter</div>
          </div>
        )}
      </div>
    </section>
  );
}

// ─── MAIN LANDING PAGE ────────────────────────────────────────────────────────
export default function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [email, setEmail] = useState('');
  const [emailDone, setEmailDone] = useState(false);
  const [activeTab, setActiveTab] = useState('feed');
  const [openFaq, setOpenFaq] = useState(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [statsRef, statsVis] = useInView();
  const [featRef, featVis] = useInView();
  const [demoRef, demoVis] = useInView();
  const [pricingRef, pricingVis] = useInView();
  const [faqRef, faqVis] = useInView();
  const [ctaRef, ctaVis] = useInView();

  const c1 = useCounter(10000, statsVis, 2200);
  const c2 = useCounter(5000, statsVis, 1800);
  const c3 = useCounter(1000000, statsVis, 2400);
  const c4 = useCounter(50000, statsVis, 2000);

  useEffect(() => {
    const onScroll = () => { setScrolled(window.scrollY > 12); setShowBackToTop(window.scrollY > 600); };
    window.addEventListener('scroll', onScroll, { passive:true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const features = [
    { icon:'📰', title:'Professional Feed', desc:'Share posts, photos, videos, polls, and articles. React with emoji, comment, and engage authentically.' },
    { icon:'🤝', title:'Smart Networking', desc:'Send connection requests, discover suggested professionals, and grow a meaningful network in your industry.' },
    { icon:'💼', title:'Jobs Board', desc:'Post openings, browse opportunities, apply in one click, and track every application in your pipeline.' },
    { icon:'💬', title:'Real-time Messaging', desc:'Private 1-on-1 and group conversations with read receipts, typing indicators, and online status.' },
    { icon:'👤', title:'Rich Profiles', desc:'Showcase experience, education, certifications, and skills with a stunning profile and banner photo.' },
    { icon:'📊', title:'Profile Analytics', desc:'See who viewed your profile, track post reach, and get insights to grow your professional presence.' },
    { icon:'🔔', title:'Smart Notifications', desc:'Stay in the loop on connection requests, messages, job updates, and application status changes.' },
    { icon:'🛡', title:'Enterprise Security', desc:'Login activity logs, suspicious login detection, session timeout, account lockout, and GDPR compliance.' },
    { icon:'🏢', title:'Company Pages', desc:'Create company profiles, post jobs, and let professionals follow your organization\'s updates.' },
  ];

  const faqs = [
    { q:'Is ConnectPro free to use?', a:'Yes! ConnectPro is 100% free forever. No credit card required. All features including jobs, messaging, analytics, and networking are completely free.' },
    { q:'How is ConnectPro different from other platforms?', a:'ConnectPro is open, modern, and built with cutting-edge tech. It has all the core professional networking features plus extras like real-time messaging, profile analytics, job application tracking, and enterprise-grade security — all for free.' },
    { q:'Is my data safe?', a:'Absolutely. We use Firebase with strict security rules, suspicious login detection, session timeout, account lockout, GDPR compliance, and full audit logging. Your data is never sold to advertisers.' },
    { q:'Can I delete my account?', a:'Yes, you can delete your account at any time from Settings > My Data. You can also export all your data before deletion. We process deletions within 30 days.' },
    { q:'Does ConnectPro have a mobile app?', a:'ConnectPro is fully responsive and works great on mobile browsers. A dedicated mobile app is coming soon.' },
    { q:'Can I post jobs?', a:'Yes! Any user can post jobs and manage applications. You can post openings and track applicants through a full pipeline with stage management.' },
  ];

  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Instrument+Serif:ital@0;1&display=swap');
    .lp * { box-sizing:border-box; margin:0; padding:0; }
    .lp { font-family:'Plus Jakarta Sans',sans-serif; background:#F8F7F5; color:#191919; overflow-x:hidden; }
    @keyframes floatCard { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
    @keyframes badgePulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.55;transform:scale(.8)} }
    @keyframes fadeUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
    @keyframes typingDot { 0%,60%,100%{opacity:.3} 30%{opacity:1} }
    @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.05)} }
    .lp-nav { position:fixed; top:0; left:0; right:0; z-index:200; height:64px; display:flex; align-items:center; padding:0 clamp(16px,5vw,80px); transition:all .2s; }
    .lp-nav.scrolled { background:rgba(255,255,255,.96); backdrop-filter:blur(12px); border-bottom:1px solid #E0DFDC; box-shadow:0 1px 3px rgba(0,0,0,0.08); }
    .feat-card { background:white; border-radius:16px; border:1px solid #E0DFDC; padding:28px; transition:all .2s; position:relative; overflow:hidden; cursor:default; }
    .feat-card::after { content:''; position:absolute; top:0; left:0; right:0; height:3px; background:#0A66C2; opacity:0; transition:opacity .2s; }
    .feat-card:hover { box-shadow:0 4px 16px rgba(0,0,0,.10); transform:translateY(-3px); }
    .feat-card:hover::after { opacity:1; }
    .faq-item { background:white; border-radius:12px; border:1px solid #E0DFDC; overflow:hidden; margin-bottom:10px; }
    .faq-q { display:flex; justify-content:space-between; align-items:center; padding:18px 20px; cursor:pointer; font-weight:600; font-size:15px; }
    .faq-a { padding:0 20px 18px; font-size:14px; color:#555; line-height:1.7; }
    .nav-link { padding:8px 14px; border-radius:99px; font-size:14px; font-weight:500; color:#555; cursor:pointer; border:none; background:none; font-family:inherit; transition:all .15s; }
    .nav-link:hover { color:#191919; background:rgba(0,0,0,.05); }
    .demo-tab { flex:1; padding:10px 12px; border-radius:9px; font-size:14px; font-weight:600; cursor:pointer; text-align:center; color:#555; transition:all .15s; border:none; background:none; font-family:inherit; }
    .demo-tab.on { background:white; color:#191919; box-shadow:0 1px 3px rgba(0,0,0,0.08); }
    .pricing-card { background:white; border-radius:20px; border:1px solid #E0DFDC; padding:32px; transition:all .2s; }
    .pricing-card.featured { background:#0A66C2; border-color:#0A66C2; color:white; box-shadow:0 12px 48px rgba(10,102,194,.35); }
    .pricing-card:hover { transform:translateY(-4px); box-shadow:0 12px 48px rgba(0,0,0,.14); }
    @media(max-width:960px) {
      .hero-grid { grid-template-columns:1fr !important; }
      .feat-grid { grid-template-columns:1fr 1fr !important; }
      .stats-grid { grid-template-columns:1fr 1fr !important; }
      .reviews-grid { grid-template-columns:1fr 1fr !important; }
      .pricing-grid { grid-template-columns:1fr !important; }
      .footer-grid { grid-template-columns:1fr 1fr !important; }
      .lp-nav-links { display:none !important; }
    }
    @media(max-width:600px) {
      .feat-grid { grid-template-columns:1fr !important; }
      .reviews-grid { grid-template-columns:1fr !important; }
      .demo-tabs-wrap { flex-wrap:wrap !important; }
    }
  `;

  return (
    <div className="lp">
      <style>{CSS}</style>

      {/* NAVBAR */}
      <nav className={`lp-nav ${scrolled?'scrolled':''}`}>
        <div style={{ width:'100%', maxWidth:1200, margin:'0 auto', display:'flex', alignItems:'center', gap:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:9, fontWeight:800, fontSize:18, color:'#0A66C2', cursor:'pointer' }} onClick={() => window.scrollTo({ top:0, behavior:'smooth' })}>
            <div style={{ width:36, height:36, background:'#0A66C2', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:800, fontSize:13 }}>CP</div>
            ConnectPro
          </div>
          <div className="lp-nav-links" style={{ display:'flex', gap:2, marginLeft:'auto' }}>
            {[['Features','#features'],['Demo','#demo'],['Reviews','#reviews'],['FAQ','#faq']].map(([label,href]) => (
              <button key={label} className="nav-link" onClick={() => document.querySelector(href)?.scrollIntoView({ behavior:'smooth' })}>{label}</button>
            ))}
          </div>
          <div style={{ display:'flex', gap:10, alignItems:'center', marginLeft:16 }}>
            <button onClick={() => navigate('/login')}
              style={{ padding:'8px 18px', borderRadius:99, fontSize:14, fontWeight:600, border:'1.5px solid #0A66C2', color:'#0A66C2', background:'transparent', cursor:'pointer', fontFamily:'inherit', transition:'all .15s' }}
              onMouseEnter={e => e.currentTarget.style.background='#EAF4FF'}
              onMouseLeave={e => e.currentTarget.style.background='transparent'}>Sign In</button>
            <button onClick={() => navigate('/register')}
              style={{ padding:'9px 20px', borderRadius:99, fontSize:14, fontWeight:600, background:'#0A66C2', color:'white', border:'none', cursor:'pointer', fontFamily:'inherit', transition:'all .15s' }}
              onMouseEnter={e => e.currentTarget.style.background='#004182'}
              onMouseLeave={e => e.currentTarget.style.background='#0A66C2'}>Get Started</button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ minHeight:'100vh', display:'flex', alignItems:'center', paddingTop:64, background:'radial-gradient(ellipse 80% 60% at 65% 40%,#EAF4FF 0%,transparent 60%),radial-gradient(ellipse 50% 50% at 15% 85%,#e8f5f0 0%,transparent 50%),#F8F7F5' }}>
        <div className="hero-grid" style={{ width:'100%', maxWidth:1200, margin:'0 auto', padding:'80px clamp(16px,5vw,80px)', display:'grid', gridTemplateColumns:'1fr 1fr', gap:64, alignItems:'center' }}>
          <div style={{ animation:'fadeUp .6s ease both' }}>
            <div style={{ display:'inline-flex', alignItems:'center', gap:8, background:'#EAF4FF', color:'#0A66C2', padding:'6px 14px 6px 10px', borderRadius:99, fontSize:13, fontWeight:600, border:'1px solid rgba(10,102,194,.2)', marginBottom:22 }}>
              <span style={{ width:7, height:7, borderRadius:'50%', background:'#0A66C2', animation:'badgePulse 2s ease infinite', display:'inline-block' }} />
              100% free · No credit card needed
            </div>
            <h1 style={{ fontSize:'clamp(38px,5.5vw,66px)', fontWeight:800, lineHeight:1.05, letterSpacing:-2, marginBottom:22 }}>
              Your professional world,<br />
              <em style={{ fontFamily:"'Instrument Serif',serif", fontStyle:'italic', color:'#0A66C2', letterSpacing:'-.5px' }}>elevated.</em>
            </h1>
            <p style={{ fontSize:17, lineHeight:1.7, color:'#555', maxWidth:460, marginBottom:36, fontWeight:400 }}>
              ConnectPro is a full-featured professional network — share your story, grow your connections, land your next role, and message the people who matter.
            </p>
            <div style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom:44 }}>
              <button onClick={() => navigate('/register')}
                style={{ padding:'15px 30px', borderRadius:99, fontSize:16, fontWeight:700, background:'#0A66C2', color:'white', border:'none', cursor:'pointer', fontFamily:'inherit', transition:'all .2s', boxShadow:'0 6px 20px rgba(10,102,194,.35)' }}
                onMouseEnter={e => { e.currentTarget.style.background='#004182'; e.currentTarget.style.transform='translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.background='#0A66C2'; e.currentTarget.style.transform='none'; }}>
                Get Started Free →
              </button>
              <button onClick={() => document.querySelector('#demo')?.scrollIntoView({ behavior:'smooth' })}
                style={{ padding:'15px 28px', borderRadius:99, fontSize:16, fontWeight:600, color:'#191919', background:'white', border:'1.5px solid #E0DFDC', cursor:'pointer', fontFamily:'inherit', transition:'all .15s' }}
                onMouseEnter={e => e.currentTarget.style.borderColor='#bbb'}
                onMouseLeave={e => e.currentTarget.style.borderColor='#E0DFDC'}>
                ▶ See how it works
              </button>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:12, fontSize:13, color:'#999' }}>
              <div style={{ display:'flex' }}>
                {[['SC','#EAF4FF','#0A66C2'],['MJ','#E6F4EA','#057642'],['AL','#EDE9FE','#6D28D9'],['JW','#FFF8E1','#b45309']].map(([i,bg,c],idx) => (
                  <div key={idx} style={{ width:32, height:32, borderRadius:'50%', border:'2.5px solid white', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, marginLeft:idx===0?0:-8, background:bg, color:c }}>{i}</div>
                ))}
              </div>
              <span>Joined by <strong style={{ color:'#191919' }}>10,000+</strong> professionals</span>
            </div>
          </div>
          <div style={{ animation:'fadeUp .6s ease .2s both' }}>
            <HeroMockup />
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <div style={{ background:'white', borderTop:'1px solid #E0DFDC', borderBottom:'1px solid #E0DFDC', padding:'28px clamp(16px,5vw,80px)' }}>
        <div style={{ maxWidth:1200, margin:'0 auto', display:'flex', alignItems:'center', justifyContent:'center', gap:'clamp(24px,5vw,60px)', flexWrap:'wrap' }}>
          {[{ n:'10K+', l:'Active Members' },{ n:'5K+', l:'Jobs Posted' },{ n:'1M+', l:'Messages Sent' },{ n:'50K+', l:'Connections Made' },{ n:'100%', l:'Free Forever' }].map((it,i) => (
            <div key={i} style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
              <div style={{ fontSize:30, fontWeight:800, letterSpacing:-1.5, lineHeight:1 }}>{it.n}</div>
              <div style={{ fontSize:12, color:'#999', fontWeight:500, marginTop:2 }}>{it.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* FEATURES */}
      <section id="features" style={{ padding:'80px clamp(16px,5vw,80px)', background:'#F8F7F5' }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <div ref={featRef} style={{ textAlign:'center', opacity:featVis?1:0, transform:featVis?'none':'translateY(28px)', transition:'all .5s' }}>
            <div style={{ display:'inline-block', padding:'5px 14px', borderRadius:99, background:'#EAF4FF', color:'#0A66C2', fontSize:12, fontWeight:700, letterSpacing:.5, textTransform:'uppercase', marginBottom:14 }}>Features</div>
            <h2 style={{ fontSize:'clamp(28px,4vw,46px)', fontWeight:800, lineHeight:1.1, letterSpacing:-1.5 }}>Everything your career needs<br />in one place</h2>
            <p style={{ fontSize:17, color:'#555', lineHeight:1.7, maxWidth:560, margin:'12px auto 0' }}>From your first post to your next opportunity — ConnectPro has the tools to move you forward.</p>
          </div>
          <div className="feat-grid" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:18, marginTop:52 }}>
            {features.map((f,i) => (
              <div key={i} className="feat-card" style={{ opacity:featVis?1:0, transform:featVis?'none':'translateY(32px)', transition:`all .5s ease ${i*70}ms` }}>
                <div style={{ width:46, height:46, borderRadius:12, background:'#EAF4FF', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, marginBottom:16 }}>{f.icon}</div>
                <div style={{ fontSize:16, fontWeight:700, marginBottom:8 }}>{f.title}</div>
                <div style={{ fontSize:14, color:'#555', lineHeight:1.65 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INTERACTIVE DEMO */}
      <section id="demo" style={{ background:'white', padding:'80px clamp(16px,5vw,80px)' }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <div ref={demoRef} style={{ textAlign:'center', opacity:demoVis?1:0, transform:demoVis?'none':'translateY(24px)', transition:'all .5s' }}>
            <div style={{ display:'inline-block', padding:'5px 14px', borderRadius:99, background:'#EAF4FF', color:'#0A66C2', fontSize:12, fontWeight:700, letterSpacing:.5, textTransform:'uppercase', marginBottom:14 }}>Live Preview</div>
            <h2 style={{ fontSize:'clamp(28px,4vw,46px)', fontWeight:800, lineHeight:1.1, letterSpacing:-1.5 }}>See ConnectPro in action</h2>
            <p style={{ fontSize:17, color:'#555', lineHeight:1.7, maxWidth:560, margin:'12px auto 0' }}>Everything is fully interactive — click around and explore all features.</p>
          </div>
          <div className="demo-tabs-wrap" style={{ display:'flex', gap:4, margin:'32px 0 20px', background:'#F3F2EF', borderRadius:12, padding:5 }}>
            {[{ key:'feed', label:'📰 Feed' },{ key:'network', label:'🤝 Network' },{ key:'jobs', label:'💼 Jobs' },{ key:'messages', label:'💬 Messages' },{ key:'analytics', label:'📊 Analytics' }].map(t => (
              <button key={t.key} className={`demo-tab ${activeTab===t.key?'on':''}`} onClick={() => setActiveTab(t.key)}>{t.label}</button>
            ))}
          </div>
          <div style={{ borderRadius:16, border:'1px solid #E0DFDC', overflow:'hidden', background:'#F3F2EF', height:420, position:'relative' }}>
            <div key={activeTab} style={{ position:'absolute', inset:0, padding:16, display:'flex', gap:12, overflow:'hidden', animation:'fadeUp .3s ease' }}>
              {activeTab==='feed' && <FeedScreen />}
              {activeTab==='network' && <NetworkScreen />}
              {activeTab==='jobs' && <JobsScreen />}
              {activeTab==='messages' && <MessagesScreen />}
              {activeTab==='analytics' && <AnalyticsScreen />}
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section style={{ padding:'80px clamp(16px,5vw,80px)', background:'linear-gradient(135deg,#0A66C2 0%,#004182 100%)' }}>
        <div style={{ maxWidth:1200, margin:'0 auto', textAlign:'center' }} ref={statsRef}>
          <div style={{ display:'inline-block', padding:'5px 14px', borderRadius:99, background:'rgba(255,255,255,.15)', color:'white', fontSize:12, fontWeight:700, letterSpacing:.5, textTransform:'uppercase', border:'1px solid rgba(255,255,255,.25)', marginBottom:14 }}>By the numbers</div>
          <h2 style={{ fontSize:'clamp(28px,4vw,46px)', fontWeight:800, color:'white', marginTop:10, letterSpacing:-1.5 }}>The network that grows with you</h2>
          <div className="stats-grid" style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:32, marginTop:48 }}>
            {[{ n:fmt(c1)+'+', l:'Active members' },{ n:fmt(c2)+'+', l:'Jobs posted' },{ n:fmt(c3)+'+', l:'Messages sent' },{ n:fmt(c4)+'+', l:'Connections made' }].map((s,i) => (
              <div key={i} style={{ opacity:statsVis?1:0, transform:statsVis?'none':'translateY(20px)', transition:`all .5s ease ${i*120}ms` }}>
                <div style={{ fontSize:'clamp(40px,5vw,60px)', fontWeight:800, color:'white', letterSpacing:-2, lineHeight:1 }}>{s.n}</div>
                <div style={{ fontSize:14, color:'rgba(255,255,255,.72)', marginTop:6, fontWeight:500 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <ReviewsSection />

      {/* PRICING */}
      <section style={{ padding:'80px clamp(16px,5vw,80px)', background:'#F8F7F5' }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <div ref={pricingRef} style={{ textAlign:'center', opacity:pricingVis?1:0, transform:pricingVis?'none':'translateY(24px)', transition:'all .5s' }}>
            <div style={{ display:'inline-block', padding:'5px 14px', borderRadius:99, background:'#EAF4FF', color:'#0A66C2', fontSize:12, fontWeight:700, letterSpacing:.5, textTransform:'uppercase', marginBottom:14 }}>Pricing</div>
            <h2 style={{ fontSize:'clamp(28px,4vw,46px)', fontWeight:800, lineHeight:1.1, letterSpacing:-1.5 }}>Simple, honest pricing</h2>
            <p style={{ fontSize:17, color:'#555', lineHeight:1.7, maxWidth:560, margin:'12px auto 0' }}>No tricks. No hidden fees. Everything is completely free.</p>
          </div>
          <div className="pricing-grid" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:24, marginTop:52 }}>
            {[
              { name:'Starter', price:'0', period:'forever', desc:'Everything you need to get started.', features:['Unlimited posts & connections','Real-time messaging','Job board access','Basic profile analytics','Company pages'], cta:'Get Started Free', featured:false },
              { name:'Professional', price:'0', period:'forever', desc:'All features, completely free.', features:['Everything in Starter','Advanced analytics','Job application tracker','Video calls','Stories','Polls & reactions','Priority notifications'], cta:"Join Now — It's Free", featured:true },
              { name:'Enterprise', price:'Custom', period:'contact us', desc:'For large organizations.', features:['Everything in Professional','Custom branding','Dedicated support','SLA guarantee','Custom integrations','On-premise option'], cta:'Contact Us', featured:false },
            ].map((plan,i) => (
              <div key={i} className={`pricing-card ${plan.featured?'featured':''}`} style={{ opacity:pricingVis?1:0, transform:pricingVis?'none':'translateY(32px)', transition:`all .55s ease ${i*100}ms` }}>
                {plan.featured && <div style={{ display:'inline-block', padding:'4px 12px', borderRadius:99, background:'rgba(255,255,255,.2)', fontSize:11, fontWeight:700, marginBottom:16, color:'white' }}>⭐ Most Popular</div>}
                <div style={{ fontSize:20, fontWeight:700, marginBottom:8, color:plan.featured?'white':'#191919' }}>{plan.name}</div>
                <div style={{ display:'flex', alignItems:'baseline', gap:4, marginBottom:8 }}>
                  {plan.price!=='Custom' && <span style={{ fontSize:13, fontWeight:600, color:plan.featured?'rgba(255,255,255,.7)':'#999' }}>$</span>}
                  <span style={{ fontSize:48, fontWeight:800, letterSpacing:-2, color:plan.featured?'white':'#191919' }}>{plan.price}</span>
                  <span style={{ fontSize:13, color:plan.featured?'rgba(255,255,255,.7)':'#999', fontWeight:500 }}>/{plan.period}</span>
                </div>
                <p style={{ fontSize:14, color:plan.featured?'rgba(255,255,255,.8)':'#555', marginBottom:24, lineHeight:1.6 }}>{plan.desc}</p>
                <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:28 }}>
                  {plan.features.map((f,j) => (
                    <div key={j} style={{ display:'flex', alignItems:'center', gap:10, fontSize:14, color:plan.featured?'rgba(255,255,255,.9)':'#444' }}>
                      <span style={{ color:plan.featured?'rgba(255,255,255,.9)':'#057642', fontWeight:700, flexShrink:0 }}>✓</span>{f}
                    </div>
                  ))}
                </div>
                <button onClick={() => navigate('/register')}
                  style={{ width:'100%', padding:13, borderRadius:99, fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'inherit', transition:'all .2s', background:plan.featured?'white':'#0A66C2', color:plan.featured?'#0A66C2':'white', border:'none' }}
                  onMouseEnter={e => e.currentTarget.style.opacity='.9'}
                  onMouseLeave={e => e.currentTarget.style.opacity='1'}>
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" style={{ padding:'80px clamp(16px,5vw,80px)', background:'white' }}>
        <div style={{ maxWidth:800, margin:'0 auto' }}>
          <div ref={faqRef} style={{ textAlign:'center', marginBottom:48, opacity:faqVis?1:0, transform:faqVis?'none':'translateY(24px)', transition:'all .5s' }}>
            <div style={{ display:'inline-block', padding:'5px 14px', borderRadius:99, background:'#EAF4FF', color:'#0A66C2', fontSize:12, fontWeight:700, letterSpacing:.5, textTransform:'uppercase', marginBottom:14 }}>FAQ</div>
            <h2 style={{ fontSize:'clamp(28px,4vw,46px)', fontWeight:800, lineHeight:1.1, letterSpacing:-1.5 }}>Frequently asked questions</h2>
          </div>
          {faqs.map((faq,i) => (
            <div key={i} className="faq-item">
              <div className="faq-q" onClick={() => setOpenFaq(openFaq===i?null:i)}>
                <span>{faq.q}</span>
                <span style={{ fontSize:20, color:'#0A66C2', transition:'transform .2s', transform:openFaq===i?'rotate(45deg)':'none', flexShrink:0 }}>+</span>
              </div>
              {openFaq===i && <div className="faq-a">{faq.a}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding:'100px clamp(16px,5vw,80px)', background:'radial-gradient(ellipse 70% 60% at 50% 100%,#EAF4FF 0%,transparent 70%),#F8F7F5', textAlign:'center' }}>
        <div style={{ maxWidth:600, margin:'0 auto' }} ref={ctaRef}>
          <div style={{ opacity:ctaVis?1:0, transform:ctaVis?'none':'translateY(24px)', transition:'all .5s' }}>
            <div style={{ display:'inline-block', padding:'5px 14px', borderRadius:99, background:'#EAF4FF', color:'#0A66C2', fontSize:12, fontWeight:700, letterSpacing:.5, textTransform:'uppercase', marginBottom:14 }}>Get Started</div>
            <h2 style={{ fontSize:'clamp(28px,4vw,46px)', fontWeight:800, lineHeight:1.1, letterSpacing:-1.5, marginTop:12 }}>
              Join the network that<br />
              <em style={{ fontFamily:"'Instrument Serif',serif", fontStyle:'italic', color:'#0A66C2' }}>works for you.</em>
            </h2>
            <p style={{ fontSize:17, color:'#555', lineHeight:1.7, margin:'12px auto 0', maxWidth:500 }}>Build your profile in minutes. Free forever, no card required.</p>
            {emailDone ? (
              <div style={{ marginTop:32, padding:20, background:'#E6F4EA', borderRadius:12, color:'#057642', fontWeight:600, fontSize:16 }}>🎉 You're on the list! We'll be in touch soon.</div>
            ) : (
              <form onSubmit={e => { e.preventDefault(); if(email.trim()) setEmailDone(true); }} style={{ display:'flex', gap:10, marginTop:32, maxWidth:460, marginLeft:'auto', marginRight:'auto', flexWrap:'wrap' }}>
                <input type="email" placeholder="Your professional email" value={email} onChange={e => setEmail(e.target.value)} required
                  style={{ flex:1, minWidth:200, padding:'14px 20px', border:'1.5px solid #E0DFDC', borderRadius:99, fontSize:15, background:'white', fontFamily:'inherit', outline:'none' }}
                  onFocus={e => e.target.style.borderColor='#0A66C2'}
                  onBlur={e => e.target.style.borderColor='#E0DFDC'} />
                <button type="submit" style={{ padding:'14px 24px', borderRadius:99, background:'#0A66C2', color:'white', fontSize:15, fontWeight:700, border:'none', cursor:'pointer', fontFamily:'inherit', whiteSpace:'nowrap' }}
                  onMouseEnter={e => e.currentTarget.style.background='#004182'}
                  onMouseLeave={e => e.currentTarget.style.background='#0A66C2'}>Get Started Free</button>
              </form>
            )}
            <p style={{ fontSize:13, color:'#999', marginTop:14 }}>✓ Free forever &nbsp;·&nbsp; ✓ No credit card &nbsp;·&nbsp; ✓ Set up in 2 minutes</p>
            <div style={{ display:'flex', gap:16, justifyContent:'center', marginTop:32, flexWrap:'wrap' }}>
              <button onClick={() => navigate('/register')}
                style={{ padding:'15px 30px', borderRadius:99, fontSize:16, fontWeight:700, background:'#0A66C2', color:'white', border:'none', cursor:'pointer', fontFamily:'inherit', boxShadow:'0 6px 20px rgba(10,102,194,.35)' }}
                onMouseEnter={e => e.currentTarget.style.background='#004182'}
                onMouseLeave={e => e.currentTarget.style.background='#0A66C2'}>Create Account →</button>
              <button onClick={() => navigate('/login')}
                style={{ padding:'15px 28px', borderRadius:99, fontSize:16, fontWeight:600, color:'#191919', background:'white', border:'1.5px solid #E0DFDC', cursor:'pointer', fontFamily:'inherit' }}
                onMouseEnter={e => e.currentTarget.style.borderColor='#bbb'}
                onMouseLeave={e => e.currentTarget.style.borderColor='#E0DFDC'}>Sign In</button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background:'#131313', padding:'52px clamp(16px,5vw,80px) 32px' }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <div className="footer-grid" style={{ display:'grid', gridTemplateColumns:'1.8fr 1fr 1fr 1fr', gap:40, marginBottom:40 }}>
            <div>
              <div style={{ display:'flex', alignItems:'center', gap:9, fontSize:17, fontWeight:800, color:'white', marginBottom:12 }}>
                <div style={{ width:32, height:32, background:'#0A66C2', borderRadius:7, display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontSize:12, fontWeight:800 }}>CP</div>
                ConnectPro
              </div>
              <p style={{ fontSize:13, color:'rgba(255,255,255,.5)', lineHeight:1.7, maxWidth:240 }}>A full-featured professional networking platform. Built with React and Firebase. 100% free to use.</p>
            </div>
            {[
              { title:'Product', links:[['Feed','/'],['Jobs','/jobs'],['Messaging','/messaging'],['Analytics','/analytics'],['Network','/network']] },
              { title:'Support', links:[['Help Center','#'],['Contact','#'],['Status','#'],['Feedback','#']] },
              { title:'Legal', links:[['Privacy Policy','/privacy'],['Terms of Service','/terms'],['Security','/privacy'],['Cookies','/privacy']] },
            ].map(col => (
              <div key={col.title}>
                <div style={{ fontSize:13, fontWeight:700, color:'white', marginBottom:14 }}>{col.title}</div>
                {col.links.map(([label,path],i) => (
                  <button key={i} onClick={() => navigate(path)}
                    style={{ display:'block', fontSize:13, color:'rgba(255,255,255,.55)', marginBottom:9, background:'none', border:'none', cursor:'pointer', fontFamily:'inherit', padding:0, textAlign:'left', transition:'color .15s' }}
                    onMouseEnter={e => e.currentTarget.style.color='white'}
                    onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,.55)'}>
                    {label}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div style={{ borderTop:'1px solid rgba(255,255,255,.08)', paddingTop:24, display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:13, color:'rgba(255,255,255,.4)', flexWrap:'wrap', gap:12 }}>
            <span>© 2026 ConnectPro. All rights reserved.</span>
            <div style={{ display:'flex', gap:16 }}>
              {['Twitter','GitHub','LinkedIn'].map(s => (
                <button key={s} style={{ background:'none', border:'none', cursor:'pointer', fontSize:13, color:'rgba(255,255,255,.45)', fontFamily:'inherit', padding:0 }}
                  onMouseEnter={e => e.currentTarget.style.color='white'}
                  onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,.45)'}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* BACK TO TOP */}
      {showBackToTop && (
        <button onClick={() => window.scrollTo({ top:0, behavior:'smooth' })}
          style={{ position:'fixed', bottom:32, right:32, width:48, height:48, borderRadius:'50%', background:'#0A66C2', color:'white', border:'none', cursor:'pointer', fontSize:20, boxShadow:'0 4px 16px rgba(10,102,194,.4)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', animation:'fadeUp .3s ease' }}>
          ↑
        </button>
      )}
    </div>
  );
}
