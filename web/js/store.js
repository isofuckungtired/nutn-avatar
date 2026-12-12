/* 資料層 v4：本機 localStorage + 可切換後端（Firebase adapter）。
 *
 * 預設不需要任何金鑰，所有功能都能在本機示範；填入 Firebase 設定後，
 * 同一個 store 會同步到 users/{uid}，並提供雲端註冊／登入／上傳／下載。
 * 內容治理、優惠券、核銷、名單與事件數據都在此集中處理。
 */

import { DEFAULT_AVATAR } from './avatar.js';
import { DEFAULT_HOME, placeLabel } from './map.js';
import {
  BADGES,
  COUPONS,
  LEADERBOARD_BASE,
  LEAD_STAGES,
  MERCHANT_BASELINE,
  MISSIONS,
  SEED_USERS,
  categoryOf,
  leadStageOf,
  pollOfDay,
  seedCheckins,
  seedEvents,
  seedNotifications,
  seedReports,
} from './data.js';
import { RATE_LIMITS, rateLimitStatus, scanText } from './moderation.js';
import { roleCan } from './roles.js';
import { APP_CONFIG } from './config.js';
import {
  backendError,
  backendKind,
  cloudConfigured,
  cloudReady,
  currentUser as cloudCurrentUser,
  initBackend,
  pullState as cloudPullState,
  pushState as cloudPushState,
  signIn as cloudSignIn,
  signOut as cloudSignOut,
  signUp as cloudSignUp,
} from './backend/index.js';

const STORAGE_KEY = 'nutn-avatar:web:v4';
const LEGACY_KEYS = ['nutn-avatar:web:v3', 'nutn-avatar:web:v2', 'nutn-avatar:web:v1'];
const REPORT_ESCALATE_AT = 3;
const ANALYTICS_CAP = 600;

const uid = (prefix = 'n') =>
  (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => dateKey(new Date());

function dayOffsetKey(offset) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return dateKey(d);
}

const noteAuthor = (id) => ({ id, nickname: SEED_USERS[id].nickname, avatar: SEED_USERS[id].avatar });
const reply = (authorId, text, h) => ({
  id: uid('r'),
  author: noteAuthor(authorId),
  text,
  createdAt: hoursAgo(h),
});

function seedNotes() {
  const made = [
    {
      author: 'u1', text: '圖書館前阿勃勒開了，經過記得抬頭 🌼', x: 20, y: 39, h: 2,
      likes: ['u2', 'u5', 'u7'], replies: [['u2', '真的超美，下午去拍！', 1.5]],
      category: 'info', tags: ['阿勃勒', '花季'],
    },
    {
      author: 'u5', text: '期末考加油！操場的夕陽很療癒 🌇', x: 40, y: 82, h: 5,
      likes: ['u1', 'u3', 'u4', 'u6'], replies: [],
      category: 'mood', tags: ['期末考', '療癒'],
    },
    {
      author: 'u3', text: '活動中心今晚社團成發，免費入場～', x: 80, y: 33.5, h: 1,
      likes: ['u1', 'u5'], replies: [['u7', '幾點開始？', 0.8], ['u3', '19:00 喔，一起來！', 0.6]],
      category: 'club', tags: ['社團成發', '免費'],
    },
    {
      author: 'u6', text: '紅樓旁邊的老榕樹下很適合發呆。', x: 57, y: 43, h: 8,
      likes: ['u4'], replies: [],
      category: 'mood', tags: ['秘密基地'],
    },
    {
      author: 'u2', text: '午餐吃什麼？學餐咖哩飯推推 🍛', x: 64, y: 19, h: 3,
      likes: ['u4', 'u8'], replies: [['u8', '咖哩加蛋必點', 2]],
      category: 'food', tags: ['學餐', '咖哩'],
    },
    {
      author: 'u4', text: '有人在操場撿到學生證嗎？名字是陳同學，撿到麻煩留言！', x: 45, y: 80, h: 1.4,
      likes: ['u1'], replies: [],
      category: 'lost', tags: ['學生證', '協尋'],
    },
    {
      author: 'u8', text: '一起練舞的夥伴招募中，晚上活動中心前見 💃', x: 78, y: 36, h: 6,
      likes: ['u3', 'u5', 'u7'], replies: [['u5', '+1 我去看看', 4]],
      category: 'club', tags: ['揪團', '練舞'],
    },
    {
      author: 'u7', text: '圖書館三樓靠窗位超讚，可以看到整排樹。', x: 14, y: 40, h: 12,
      likes: ['u1', 'u2'], replies: [],
      category: 'study', tags: ['圖書館', '靠窗'],
    },
    {
      author: 'u1', text: '今天在校門口看到超可愛的校狗 🐶', x: 52, y: 92, h: 0.5,
      likes: ['u2', 'u3', 'u4', 'u5'], replies: [['u4', '是那隻黃色的嗎！', 0.3]],
      category: 'info', tags: ['校狗', '日常'],
    },
    {
      author: 'u3', text: '學餐隱藏吃法：咖哩＋半熟蛋＋免費紅茶，整套不到 80 元。', x: 66, y: 14, h: 2.2,
      likes: ['u2', 'u4', 'u6', 'u8'], replies: [['u2', '今晚就吃這個', 1.1]],
      category: 'food', tags: ['省錢', '隱藏菜單'],
    },
    {
      author: 'u7', text: '紅樓中庭下午有免費講座，主題是畢業製作與作品集。', x: 46, y: 30, h: 4.4,
      likes: ['u1', 'u3'], replies: [],
      category: 'event', tags: ['講座', '免費'],
    },
    {
      author: 'u6', text: '在大門附近撿到一張悠遊卡，已送到警衛室。', x: 51, y: 90, h: 7.5,
      likes: ['u4', 'u8'], replies: [],
      category: 'lost', tags: ['悠遊卡', '失物'],
    },
    {
      author: 'u6', text: '（示範待審核）明天下午的普通物理實驗課會照常嗎？', x: 50, y: 60, h: 0.8,
      likes: [], replies: [], status: 'pending',
      category: 'info', tags: ['待審核', '示範'],
    },
  ];

  return made.map((n, index) => ({
    id: `seed-${index + 1}`,
    author: noteAuthor(n.author),
    text: n.text,
    x: n.x,
    y: n.y,
    place: placeLabel(n.x, n.y),
    createdAt: hoursAgo(n.h),
    likedBy: n.likes.slice(),
    replies: n.replies.map(([who, text, h]) => reply(who, text, h)),
    status: n.status || 'approved',
    category: n.category || 'info',
    tags: n.tags || [],
    anonymous: false,
    seed: true,
  }));
}

function freshMissions() {
  return { date: todayKey(), progress: {}, claimed: [] };
}

function freshPolls() {
  return { date: todayKey(), choice: null };
}

function freshAnalytics() {
  return { events: [], sessions: { count: 1, firstAt: new Date().toISOString() } };
}

function freshState() {
  return {
    version: 4,
    user: null,
    notes: seedNotes(),
    gameBest: 0,
    missions: freshMissions(),
    polls: freshPolls(),
    checkins: seedCheckins(),
    checkinLog: {},
    events: seedEvents().map((e) => ({ rsvpBy: [], ...e })),
    notifications: seedNotifications(),
    reports: seedReports(),
    leads: [],
    seenBadges: [],
    /* v4 治理 */
    auditLog: [],
    sanctions: [],
    appeals: [],
    /* v4 商業與數據 */
    analytics: freshAnalytics(),
    coupons: COUPONS.map((coupon) => ({ ...coupon })),
    couponClaims: [],
    redemptions: [],
    roiSettings: {},
    demoRole: 'student',
  };
}

let state = freshState();

/* 雲端狀態（不寫入 localStorage，避免把 uid 當成可公開資料） */
const cloud = {
  configured: false,
  kind: 'local',
  ready: false,
  error: '',
  user: null,
  lastSyncAt: null,
  syncing: false,
};
let initialized = false;
let cloudTimer = null;
let cloudStatusNote = '';

function persistLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* 私密模式或額度不足時，僅保留記憶體狀態 */
  }
}

function persist() {
  persistLocal();
  scheduleCloudSync();
}

function scheduleCloudSync() {
  if (!cloud.user || cloud.kind !== 'firebase' || !cloud.ready) return;
  if (cloudTimer) clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => { pushCloud({ silent: true }); }, 1200);
}

function normalizeUser(user) {
  if (!user) return null;
  return {
    xp: 40,
    activeDays: [todayKey()],
    interests: [],
    savedNoteIds: [],
    ...user,
    activeDays: Array.isArray(user.activeDays) && user.activeDays.length ? user.activeDays : [todayKey()],
    interests: Array.isArray(user.interests) ? user.interests : [],
    savedNoteIds: Array.isArray(user.savedNoteIds) ? user.savedNoteIds : [],
  };
}

function normalizeNote(note) {
  return {
    status: 'approved',
    likedBy: [],
    replies: [],
    category: 'info',
    tags: [],
    anonymous: false,
    moderation: null,
    ...note,
    likedBy: Array.isArray(note.likedBy) ? note.likedBy : [],
    replies: Array.isArray(note.replies) ? note.replies : [],
    tags: Array.isArray(note.tags) ? note.tags : [],
  };
}

function normalizeAnalytics(input) {
  const events = (Array.isArray(input?.events) ? input.events : [])
    .filter((event) => event && event.name && event.at)
    .slice(-ANALYTICS_CAP);
  return {
    events,
    sessions: input?.sessions && typeof input.sessions === 'object'
      ? input.sessions
      : { count: 1, firstAt: new Date().toISOString() },
  };
}

function normalizeCoupon(coupon) {
  return {
    active: true,
    quota: null,
    description: '',
    reward: '',
    emoji: '🎟️',
    ...coupon,
    active: coupon.active !== false,
  };
}

function normalizeClaim(claim) {
  return {
    status: 'claimed',
    redeemedAt: null,
    redemptionId: null,
    ...claim,
  };
}

export function hydrate(parsed) {
  state = {
    version: 4,
    user: normalizeUser(parsed.user),
    notes: (Array.isArray(parsed.notes) ? parsed.notes : seedNotes()).map(normalizeNote),
    gameBest: Number(parsed.gameBest) || 0,
    missions: parsed.missions?.date ? parsed.missions : freshMissions(),
    polls: parsed.polls?.date ? parsed.polls : freshPolls(),
    checkins: parsed.checkins && typeof parsed.checkins === 'object' ? parsed.checkins : seedCheckins(),
    checkinLog: parsed.checkinLog && typeof parsed.checkinLog === 'object' ? parsed.checkinLog : {},
    events: (Array.isArray(parsed.events) && parsed.events.length ? parsed.events : seedEvents())
      .map((e) => ({ rsvpBy: [], ...e })),
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : seedNotifications(),
    reports: Array.isArray(parsed.reports) ? parsed.reports : seedReports(),
    leads: (Array.isArray(parsed.leads) ? parsed.leads : []).map((lead) => ({
      stage: 'new',
      ...lead,
    })),
    seenBadges: Array.isArray(parsed.seenBadges) ? parsed.seenBadges : null,
    auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
    sanctions: Array.isArray(parsed.sanctions) ? parsed.sanctions : [],
    appeals: Array.isArray(parsed.appeals) ? parsed.appeals : [],
    analytics: normalizeAnalytics(parsed.analytics),
    coupons: (Array.isArray(parsed.coupons) && parsed.coupons.length ? parsed.coupons : COUPONS)
      .map(normalizeCoupon),
    couponClaims: (Array.isArray(parsed.couponClaims) ? parsed.couponClaims : []).map(normalizeClaim),
    redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
    roiSettings: parsed.roiSettings && typeof parsed.roiSettings === 'object' ? parsed.roiSettings : {},
    demoRole: ['student', 'moderator', 'merchant', 'admin'].includes(parsed.demoRole) ? parsed.demoRole : 'student',
  };
  if (!Array.isArray(state.seenBadges)) {
    state.seenBadges = badgesForUser().filter((badge) => badge.unlocked).map((badge) => badge.id);
  }
}

function hydrateLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.notes)) {
        hydrate(parsed);
        return { source: 'v4' };
      }
    }
    for (const key of LEGACY_KEYS) {
      const legacy = localStorage.getItem(key);
      if (!legacy) continue;
      const parsed = JSON.parse(legacy);
      if (parsed && Array.isArray(parsed.notes)) {
        hydrate(parsed);
        return { source: key };
      }
    }
  } catch {
    state = freshState();
  }
  return { source: 'fresh' };
}

function migrateSeenBadges() {
  if (!Array.isArray(state.seenBadges)) {
    state.seenBadges = badgesForUser().filter((badge) => badge.unlocked).map((badge) => badge.id);
  }
}

export async function init() {
  if (initialized) return { source: 'cached', ...cloudStatus() };
  const localResult = hydrateLocal();
  migrateSeenBadges();

  const backend = await initBackend();
  cloud.kind = backend.kind;
  cloud.configured = cloudConfigured();
  cloud.ready = cloudReady();
  cloud.error = backendError() || '';

  if (cloud.ready) {
    const user = cloudCurrentUser();
    if (user) {
      cloud.user = user;
      const remote = await cloudPullState(user.uid);
      if (remote.ok && remote.state && Array.isArray(remote.state.notes)) {
        hydrate({ ...remote.state, version: 4 });
        cloudStatusNote = '已載入雲端資料';
      } else if (remote.ok && !remote.state) {
        await cloudPushState(user.uid, state);
        cloud.lastSyncAt = new Date().toISOString();
        cloudStatusNote = '已建立雲端備份';
      } else if (!remote.ok) {
        cloudStatusNote = remote.reason || '雲端讀取失敗，暫用本機資料';
      }
    }
  }

  initialized = true;
  persist();
  return { source: localResult.source, ...cloudStatus() };
}


export const getState = () => state;

/* ---------- 後端狀態與示範角色 ---------- */

function emitCloud() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('app:cloud', { detail: cloudStatus() }));
  }
}

export function cloudStatus() {
  return {
    configured: cloudConfigured(),
    kind: cloud.kind,
    ready: cloud.ready,
    error: cloud.error || backendError() || '',
    user: cloud.user ? { ...cloud.user } : null,
    lastSyncAt: cloud.lastSyncAt,
    syncing: cloud.syncing,
    note: cloudStatusNote,
    demoMode: APP_CONFIG.demoMode,
    version: APP_CONFIG.version,
  };
}

export function currentDemoRole() {
  return state.demoRole || 'student';
}

export function setDemoRole(roleId) {
  if (!['student', 'moderator', 'merchant', 'admin'].includes(roleId)) return false;
  state.demoRole = roleId;
  addAudit('role_switch', { role: roleId }, { type: 'role', id: roleId });
  trackEvent('role_switch', { role: roleId });
  persist();
  return true;
}

export async function signUpCloud({ email, password }) {
  if (!cloud.configured) return { ok: false, reason: '尚未填入 Firebase 設定，目前是「本機示範模式」。' };
  const result = await cloudSignUp({ email, password });
  if (!result.ok) return result;
  cloud.user = result.user;
  cloud.ready = true;
  cloud.error = '';
  const localSnapshot = JSON.parse(JSON.stringify(state));
  const remote = await cloudPullState(result.user.uid);
  if (remote.ok && remote.state && Array.isArray(remote.state.notes)) {
    hydrate(remote.state);
    cloudStatusNote = '這個帳號已有雲端資料，已載入';
  } else {
    hydrate(localSnapshot);
    const pushed = await cloudPushState(result.user.uid, state);
    cloudStatusNote = pushed.ok ? '已把本機資料上傳成雲端備份' : (pushed.reason || '雲端上傳失敗');
    if (pushed.ok) cloud.lastSyncAt = new Date().toISOString();
  }
  persistLocal();
  trackEvent('auth_signup', { backend: 'firebase' });
  emitCloud();
  return { ok: true, user: cloud.user, status: cloudStatus() };
}

export async function signInCloud({ email, password }) {
  if (!cloud.configured) return { ok: false, reason: '尚未填入 Firebase 設定，目前是「本機示範模式」。' };
  const result = await cloudSignIn({ email, password });
  if (!result.ok) return result;
  cloud.user = result.user;
  cloud.ready = true;
  cloud.error = '';
  const remote = await cloudPullState(result.user.uid);
  let restored = false;
  if (remote.ok && remote.state && Array.isArray(remote.state.notes)) {
    hydrate(remote.state);
    restored = true;
    cloudStatusNote = '已下載雲端資料到此裝置';
  } else if (remote.ok) {
    const pushed = await cloudPushState(result.user.uid, state);
    cloudStatusNote = pushed.ok ? '新帳號，已建立第一份雲端備份' : (pushed.reason || '雲端上傳失敗');
    if (pushed.ok) cloud.lastSyncAt = new Date().toISOString();
  } else {
    cloudStatusNote = remote.reason || '雲端讀取失敗，暫用本機資料';
  }
  persistLocal();
  trackEvent('auth_signin', { backend: 'firebase', restored });
  emitCloud();
  return { ok: true, user: cloud.user, restored, status: cloudStatus() };
}

export async function signOutCloud() {
  const result = await cloudSignOut();
  if (cloudTimer) { clearTimeout(cloudTimer); cloudTimer = null; }
  cloud.user = null;
  cloudStatusNote = result.ok ? '已登出雲端帳號，資料仍保留在本機' : (result.reason || '登出失敗');
  trackEvent('auth_signout', {});
  emitCloud();
  return result;
}

export async function pushCloud({ silent = false } = {}) {
  if (!cloud.user) return { ok: false, reason: '尚未登入雲端帳號' };
  if (cloud.kind !== 'firebase') return { ok: false, reason: '目前是本機示範模式，沒有雲端可上傳' };
  cloud.syncing = true;
  emitCloud();
  const result = await cloudPushState(cloud.user.uid, state);
  cloud.syncing = false;
  if (result.ok) {
    cloud.lastSyncAt = new Date().toISOString();
    cloud.error = '';
    cloudStatusNote = '已上傳到雲端';
  } else {
    cloud.error = result.reason || '雲端上傳失敗';
    cloudStatusNote = cloud.error;
  }
  if (!silent) trackEvent('cloud_push', { ok: result.ok });
  emitCloud();
  return result;
}

export async function pullCloud() {
  if (!cloud.user) return { ok: false, reason: '尚未登入雲端帳號' };
  if (cloud.kind !== 'firebase') return { ok: false, reason: '目前是本機示範模式，沒有雲端資料' };
  const remote = await cloudPullState(cloud.user.uid);
  if (!remote.ok) {
    cloud.error = remote.reason || '雲端讀取失敗';
    emitCloud();
    return remote;
  }
  if (!remote.state || !Array.isArray(remote.state.notes)) {
    return { ok: false, reason: '雲端還沒有資料，請先按「上傳」建立備份' };
  }
  hydrate(remote.state);
  persistLocal();
  cloud.lastSyncAt = new Date().toISOString();
  cloudStatusNote = '已從雲端下載並覆蓋本機資料';
  trackEvent('cloud_pull', { ok: true });
  emitCloud();
  return { ok: true, state };
}


export function isSchoolEmail(email) {
  return /^[\w.+-]+@(mail\.)?nutn\.edu\.tw$/i.test(String(email || '').trim());
}

/* ---------- 使用者 ---------- */

export function createUser({ email, nickname, avatar, interests = [] }) {
  state.user = {
    id: uid('u'),
    email: email || null,
    nickname,
    avatar: { ...DEFAULT_AVATAR, ...avatar },
    home: { ...DEFAULT_HOME },
    createdAt: new Date().toISOString(),
    xp: 40,
    activeDays: [todayKey()],
    interests: interests.slice(0, 6),
    savedNoteIds: [],
  };
  state.missions = freshMissions();
  state.checkinLog = {};
  notify({
    emoji: '🎉',
    title: '歡迎加入南大分身',
    body: '完成每日任務、簽到與留言就能累積 XP。先從探索頁的「今日任務」開始吧。',
  });
  persist();
  return state.user;
}

export function updateUser(patch) {
  if (!state.user) return;
  state.user = { ...state.user, ...patch };
  persist();
}

export function logout() {
  state.user = null;
  persist();
}

/* ---------- 等級／活躍 ---------- */

const LEVEL_TITLES = ['南大新鮮人', '校園探索者', '校園熟客', '人氣新星', '校園意見領袖', '南大傳奇'];

export function levelInfo(xp = state.user?.xp || 0) {
  let level = 1;
  let need = 100;
  let remaining = Math.max(0, xp);
  while (remaining >= need && level < 99) {
    remaining -= need;
    level += 1;
    need = 100 + (level - 1) * 40;
  }
  return {
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    xp: Math.max(0, xp),
    into: remaining,
    need,
    progress: Math.min(1, remaining / need),
    toNext: Math.max(0, need - remaining),
  };
}

function recordActiveDay() {
  const user = state.user;
  if (!user) return;
  const today = todayKey();
  const days = Array.isArray(user.activeDays) ? user.activeDays : [];
  if (!days.includes(today)) days.push(today);
  days.sort();
  user.activeDays = days.slice(-60);
}

export function streakCount() {
  const user = state.user;
  if (!user) return 0;
  const set = new Set(Array.isArray(user.activeDays) ? user.activeDays : []);
  let count = 0;
  let offset = set.has(todayKey()) ? 0 : -1;
  while (set.has(dayOffsetKey(offset))) {
    count += 1;
    offset -= 1;
  }
  return count;
}

export function addXp(amount, reason = '') {
  const user = state.user;
  if (!user) return levelInfo(0);
  const before = levelInfo(user.xp || 0).level;
  user.xp = Math.max(0, (user.xp || 0) + Math.max(0, Math.round(amount)));
  recordActiveDay();
  persist();
  const result = { ...levelInfo(user.xp), reason };
  emitAchievements(before);
  return result;
}

/* 偵測升級與新徽章，透過事件讓 UI 播放慶祝動畫 */
function emitAchievements(previousLevel = null) {
  if (!state.user) return { badges: [], levelUp: null };
  if (!Array.isArray(state.seenBadges)) state.seenBadges = [];
  const seen = new Set(state.seenBadges);
  const unlocked = badgesForUser().filter((badge) => badge.unlocked);
  const fresh = unlocked.filter((badge) => !seen.has(badge.id));
  if (fresh.length) state.seenBadges = [...seen, ...fresh.map((badge) => badge.id)];
  const info = levelInfo(state.user.xp || 0);
  const levelUp = previousLevel != null && info.level > previousLevel
    ? { level: info.level, title: info.title }
    : null;
  if (fresh.length || levelUp) {
    persist();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('app:achievement', {
        detail: { badges: fresh, levelUp },
      }));
    }
  }
  return { badges: fresh, levelUp };
}

/* ---------- 每日任務 ---------- */

export function ensureMissions() {
  const today = todayKey();
  if (!state.missions || state.missions.date !== today) {
    state.missions = freshMissions();
    persist();
  }
  return state.missions;
}

function bumpMission(id, amount = 1) {
  if (!state.user) return;
  const missions = ensureMissions();
  missions.progress[id] = (missions.progress[id] || 0) + amount;
  persist();
}

export function missionList() {
  const missions = ensureMissions();
  return MISSIONS.map((m) => {
    const progress = Math.min(m.target, missions.progress[m.id] || 0);
    return {
      ...m,
      progress,
      done: progress >= m.target,
      claimed: missions.claimed.includes(m.id),
    };
  });
}

export function claimMission(id) {
  if (!state.user) return { ok: false, reason: '請先登入' };
  const missions = ensureMissions();
  const mission = MISSIONS.find((m) => m.id === id);
  if (!mission) return { ok: false, reason: '找不到任務' };
  if (missions.claimed.includes(id)) return { ok: false, reason: '已領取' };
  if ((missions.progress[id] || 0) < mission.target) return { ok: false, reason: '尚未完成' };
  missions.claimed.push(id);
  const level = addXp(mission.xp, mission.label);
  return { ok: true, xp: mission.xp, level };
}

export function claimAllMissions() {
  if (!state.user) return { count: 0, xp: 0 };
  const missions = ensureMissions();
  let count = 0;
  let xp = 0;
  for (const mission of MISSIONS) {
    if (missions.claimed.includes(mission.id)) continue;
    if ((missions.progress[mission.id] || 0) < mission.target) continue;
    missions.claimed.push(mission.id);
    count += 1;
    xp += mission.xp;
  }
  if (xp > 0) addXp(xp, '每日任務');
  else persist();
  return { count, xp };
}

/* ---------- 每日校園投票 ---------- */

export function dailyPoll() {
  const today = todayKey();
  if (!state.polls || state.polls.date !== today) {
    state.polls = freshPolls();
    persist();
  }
  const poll = pollOfDay();
  const choice = state.polls.choice || null;
  const counts = poll.options.map((option, index) => ({
    ...option,
    count: (poll.seed[index] || 0) + (choice === option.id ? 1 : 0),
  }));
  const total = counts.reduce((sum, option) => sum + option.count, 0);
  return {
    id: poll.id,
    question: poll.question,
    emoji: poll.emoji,
    options: counts.map((option) => ({
      ...option,
      pct: total ? Math.round((option.count / total) * 100) : 0,
    })),
    total,
    choice,
    voted: Boolean(choice),
  };
}

export function votePoll(optionId) {
  if (!state.user) return { ok: false, reason: '請先登入' };
  const poll = dailyPoll();
  if (poll.voted) return { ok: false, reason: '今天已經投過票了', already: true, poll };
  if (!poll.options.some((option) => option.id === optionId)) return { ok: false, reason: '找不到這個選項' };
  state.polls.choice = optionId;
  persist();
  bumpMission('vote');
  trackEvent('poll_vote', { optionId });
  addXp(3, '校園投票');
  return { ok: true, poll: dailyPoll(), xp: 3 };
}

/* ---------- 校園簽到 ---------- */

export function getCheckin() {
  const today = todayKey();
  return { date: today, spots: state.checkinLog?.[today] || {} };
}

export function checkIn(spotId, statusId) {
  if (!state.user) return { ok: false, reason: '請先登入' };
  const today = todayKey();
  if (!state.checkinLog) state.checkinLog = {};
  const day = state.checkinLog[today] || (state.checkinLog[today] = {});
  if (day[spotId]) {
    return { ok: false, reason: '今天已經在這個地點簽到過了', already: true, status: day[spotId].status };
  }
  day[spotId] = { status: statusId, at: new Date().toISOString() };
  const crowd = state.checkins?.[spotId];
  if (crowd) {
    crowd.counts = crowd.counts || {};
    crowd.counts[statusId] = (crowd.counts[statusId] || 0) + 1;
    crowd.updatedAt = new Date().toISOString();
  }
  bumpMission('checkin');
  trackEvent('checkin', { spotId, statusId });
  addXp(5, '校園簽到');
  const streak = streakCount();
  persist();
  return {
    ok: true,
    spotId,
    status: statusId,
    streak,
    todayCount: Object.keys(day).length,
  };
}

/* ---------- 內容治理輔助 ---------- */

export function activeSanctionFor(userId = state.user?.id) {
  if (!userId) return null;
  return (state.sanctions || []).find((item) => item.userId === userId && item.active) || null;
}

export function isSuspended(userId = state.user?.id) {
  return Boolean(activeSanctionFor(userId));
}

const RATE_EVENT_NAMES = {
  note: ['note_create', 'note_review', 'note_blocked'],
  reply: ['reply_create'],
  report: ['report_create'],
};

function recentModerationTimes(kind) {
  const names = RATE_EVENT_NAMES[kind] || [];
  return (state.analytics?.events || [])
    .filter((event) => names.includes(event.name))
    .map((event) => event.at);
}

export function moderationStatus(kind = 'note') {
  const rule = RATE_LIMITS[kind];
  const status = rateLimitStatus(recentModerationTimes(kind), kind);
  return { ...status, label: rule?.label || kind };
}

function suspensionMessage(sanction) {
  const until = sanction?.until ? new Date(sanction.until) : null;
  const suffix = until && Number.isFinite(until.getTime())
    ? `（至 ${until.getFullYear()}/${until.getMonth() + 1}/${until.getDate()}）`
    : '（待管理員解除）';
  return `你的帳號目前暫停發言${suffix}：${sanction?.reason || '違反校園社群規範'}`;
}

/* ---------- 留言 ---------- */

export function getNote(id) {
  return state.notes.find((n) => n.id === id) || null;
}

export function visibleNotes() {
  return state.notes.filter((n) => n.status === 'approved' || n.author.id === state.user?.id);
}

export function approvedNotes() {
  return state.notes.filter((n) => n.status === 'approved');
}

export function normalizeTags(tags) {
  const list = Array.isArray(tags) ? tags : String(tags || '').split(/[,，\s#]+/);
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const tag = String(raw || '').trim().slice(0, 10);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
    if (out.length >= 3) break;
  }
  return out;
}

export function addNote({ text, x, y, place, category = 'info', tags = [], anonymous = false }) {
  if (!state.user) return { ok: false, reason: '請先登入' };

  const sanction = activeSanctionFor(state.user.id);
  if (sanction) {
    return { ok: false, suspended: true, reason: suspensionMessage(sanction), sanction };
  }

  const rate = moderationStatus('note');
  if (!rate.ok) {
    const retry = rate.retryAt ? `請在 ${new Date(rate.retryAt).getHours()}:${String(new Date(rate.retryAt).getMinutes()).padStart(2, '0')} 後再試。` : '';
    return {
      ok: false,
      rateLimited: true,
      reason: `1 小時內最多發布 ${rate.max} 則留言，${retry}`,
      retryAt: rate.retryAt,
    };
  }

  const cleanText = String(text).trim();
  const cleanTags = normalizeTags(tags);
  const scan = scanText(`${cleanText} ${cleanTags.join(' ')}`);

  if (scan.decision === 'block') {
    addAudit('note_block', scan.summary || '內容違規', { type: 'note', id: null }, { flags: scan.flags.map((flag) => flag.id) });
    trackEvent('note_blocked', { flags: scan.flags.map((flag) => flag.id) });
    return {
      ok: false,
      blocked: true,
      flags: scan.flags,
      reason: `內容涉及「${scan.summary}」，已阻擋。請移除敏感個資或不當文字後再送出。`,
    };
  }

  const cat = categoryOf(category);
  const note = {
    id: uid('note'),
    author: {
      id: state.user.id,
      nickname: state.user.nickname,
      avatar: state.user.avatar,
    },
    text: cleanText,
    x,
    y,
    place: place || placeLabel(x, y),
    createdAt: new Date().toISOString(),
    likedBy: [],
    replies: [],
    status: 'pending',
    category: cat.id === 'all' ? 'info' : cat.id,
    tags: cleanTags,
    anonymous: Boolean(anonymous),
    moderation: {
      decision: scan.decision,
      flags: scan.flags,
      summary: scan.summary,
      at: new Date().toISOString(),
      source: 'auto',
    },
  };
  state.notes.unshift(note);
  bumpMission('note');
  addAudit('note_create', scan.decision === 'review' ? '新留言自動標記待審' : '新留言待審核', {
    type: 'note',
    id: note.id,
  }, { flags: scan.flags.map((flag) => flag.id) });
  trackEvent(scan.decision === 'review' ? 'note_review' : 'note_create', {
    noteId: note.id,
    flags: scan.flags.map((flag) => flag.id),
  });
  persist();
  emitAchievements();
  return { ok: true, note, review: scan.decision === 'review', flags: scan.flags };
}

export function approveNote(id) {
  const note = getNote(id);
  if (!note) return false;
  note.status = 'approved';
  note.moderation = {
    ...(note.moderation || {}),
    reviewedAt: new Date().toISOString(),
    reviewedBy: state.user?.id || 'demo-admin',
    decision: 'allow',
  };
  addAudit('note_approve', `通過留言：${note.text.slice(0, 24)}`, { type: 'note', id });
  trackEvent('note_approve', { noteId: id });
  persist();
  return true;
}

export function deleteNote(id) {
  state.notes = state.notes.filter((n) => n.id !== id);
  if (state.user) {
    state.user.savedNoteIds = (state.user.savedNoteIds || []).filter((nid) => nid !== id);
  }
  persist();
}

export function toggleLike(id) {
  const note = getNote(id);
  const user = state.user;
  if (!note || !user) return false;
  const idx = note.likedBy.indexOf(user.id);
  if (idx >= 0) note.likedBy.splice(idx, 1);
  else note.likedBy.push(user.id);
  persist();
  return idx < 0;
}

export function isLiked(note) {
  return Boolean(state.user && note.likedBy.includes(state.user.id));
}

export function addReply(noteId, text) {
  const note = getNote(noteId);
  const user = state.user;
  if (!note || !user || !String(text).trim()) {
    return { ok: false, reason: '找不到留言或內容為空' };
  }

  const sanction = activeSanctionFor(user.id);
  if (sanction) return { ok: false, suspended: true, reason: suspensionMessage(sanction) };

  const rate = moderationStatus('reply');
  if (!rate.ok) {
    return { ok: false, rateLimited: true, reason: `回覆太頻繁，1 小時內最多 ${rate.max} 則。` };
  }

  const cleanText = String(text).trim();
  const scan = scanText(cleanText);
  if (scan.decision === 'block') {
    addAudit('reply_block', scan.summary || '回覆違規', { type: 'note', id: noteId }, { flags: scan.flags.map((flag) => flag.id) });
    trackEvent('note_blocked', { flags: scan.flags.map((flag) => flag.id), kind: 'reply' });
    return {
      ok: false,
      blocked: true,
      flags: scan.flags,
      reason: `回覆涉及「${scan.summary}」，請修改後再送出。`,
    };
  }

  const item = {
    id: uid('r'),
    author: { id: user.id, nickname: user.nickname, avatar: user.avatar },
    text: cleanText,
    createdAt: new Date().toISOString(),
    status: scan.decision === 'review' ? 'pending' : 'approved',
    moderation: scan.decision === 'review'
      ? { decision: 'review', flags: scan.flags, summary: scan.summary, at: new Date().toISOString() }
      : null,
  };
  note.replies.push(item);
  bumpMission('reply');
  trackEvent('reply_create', { noteId, flags: scan.flags.map((flag) => flag.id) });
  persist();
  return { ok: true, item, review: scan.decision === 'review', flags: scan.flags };
}


/* ---------- 收藏 ---------- */

export function isSaved(noteOrId) {
  const id = typeof noteOrId === 'string' ? noteOrId : noteOrId?.id;
  return Boolean(state.user && id && (state.user.savedNoteIds || []).includes(id));
}

export function toggleSave(noteOrId) {
  const id = typeof noteOrId === 'string' ? noteOrId : noteOrId?.id;
  if (!state.user || !id) return false;
  const list = state.user.savedNoteIds || (state.user.savedNoteIds = []);
  const idx = list.indexOf(id);
  if (idx >= 0) list.splice(idx, 1);
  else list.unshift(id);
  persist();
  return idx < 0;
}

export function savedNotes() {
  const ids = state.user?.savedNoteIds || [];
  return ids.map((id) => getNote(id)).filter((n) => n);

  /* 保留順序：最新收藏在前 */
}

/* ---------- 活動 ---------- */

export function events() {
  return state.events.slice().sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
}

export function isGoing(eventId) {
  const user = state.user;
  if (!user) return false;
  const ev = state.events.find((e) => e.id === eventId);
  return Boolean(ev && (ev.rsvpBy || []).includes(user.id));
}

export function toggleEventRsvp(eventId) {
  const user = state.user;
  const ev = state.events.find((e) => e.id === eventId);
  if (!user || !ev) return false;
  ev.rsvpBy = ev.rsvpBy || [];
  const idx = ev.rsvpBy.indexOf(user.id);
  if (idx >= 0) {
    ev.rsvpBy.splice(idx, 1);
    ev.going = Math.max(0, (ev.going || 0) - 1);
  } else {
    ev.rsvpBy.push(user.id);
    ev.going = (ev.going || 0) + 1;
  }
  trackEvent('rsvp', { eventId, going: idx < 0 });
  persist();
  return idx < 0;
}

/* ---------- 通知 ---------- */

export function notifications() {
  return state.notifications.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function unreadCount() {
  return state.notifications.filter((n) => !n.read).length;
}

export function notify({ emoji = '🔔', title, body }) {
  state.notifications.unshift({
    id: uid('nt'),
    emoji,
    title,
    body,
    createdAt: new Date().toISOString(),
    read: false,
  });
  state.notifications = state.notifications.slice(0, 30);
  persist();
}

export function markNotificationsRead() {
  state.notifications.forEach((n) => { n.read = true; });
  persist();
}

/* ---------- 稽核紀錄 ---------- */

export function addAudit(action, detail, target = {}, meta = {}) {
  if (!Array.isArray(state.auditLog)) state.auditLog = [];
  state.auditLog.unshift({
    id: uid('log'),
    at: new Date().toISOString(),
    actorId: state.user?.id || 'system',
    actorName: state.user?.nickname || '系統',
    actorRole: state.demoRole || 'student',
    action,
    detail: String(detail || ''),
    targetType: target.type || null,
    targetId: target.id || null,
    meta,
  });
  state.auditLog = state.auditLog.slice(0, 200);
}

export function auditLog(limit = 30) {
  return (state.auditLog || []).slice(0, limit);
}

/* ---------- 檢舉 ---------- */

export function reportNote(noteId, reason) {
  const user = state.user;
  const note = getNote(noteId);
  if (!user || !note) return { ok: false, reason: '找不到留言' };

  const rate = moderationStatus('report');
  if (!rate.ok) {
    return { ok: false, rateLimited: true, reason: `檢舉太頻繁，1 小時內最多 ${rate.max} 次。` };
  }
  if (state.reports.some((r) => r.noteId === noteId && r.by === user.id)) {
    return { ok: false, reason: '你已經檢舉過這則留言' };
  }

  state.reports.push({
    id: uid('rp'),
    noteId,
    by: user.id,
    reason: String(reason || '其他').slice(0, 80),
    createdAt: new Date().toISOString(),
    resolved: false,
  });
  trackEvent('report_create', { noteId });

  const openReports = state.reports.filter((r) => r.noteId === noteId && !r.resolved);
  let escalated = false;
  if (openReports.length >= REPORT_ESCALATE_AT && note.status !== 'quarantined' && note.status !== 'rejected') {
    note.status = 'quarantined';
    note.moderation = {
      ...(note.moderation || {}),
      decision: 'quarantine',
      quarantinedAt: new Date().toISOString(),
      quarantineReason: `累積 ${openReports.length} 件檢舉，暫停公開`,
    };
    escalated = true;
    addAudit('report_escalate', `累積 ${openReports.length} 件檢舉，留言自動隔離`, { type: 'note', id: noteId });
    trackEvent('report_escalate', { noteId, reports: openReports.length });
    notify({
      emoji: '🛡️',
      title: '檢舉已升級處理（示範）',
      body: `一則留言累積 ${openReports.length} 件檢舉，已自動隔離並進入管理員佇列。`,
    });
  }

  persist();
  return { ok: true, escalated };
}

/* ---------- 內容治理（示範後台） ---------- */

export function pendingNotes() {
  return state.notes.filter((note) => note.status === 'pending');
}

export function rejectedNotes() {
  return state.notes.filter((note) => note.status === 'rejected');
}

export function quarantinedNotes() {
  return state.notes.filter((note) => note.status === 'quarantined');
}

export function flaggedNotes() {
  return state.notes.filter((note) => (note.moderation?.flags || []).length > 0);
}

export function reportsQueue() {
  return (state.reports || [])
    .filter((report) => !report.resolved)
    .map((report) => ({ ...report, note: getNote(report.noteId) || null }));
}

function closeReportsFor(noteId, action) {
  (state.reports || []).forEach((report) => {
    if (report.noteId === noteId && !report.resolved) {
      report.resolved = true;
      report.action = action;
      report.resolvedAt = new Date().toISOString();
    }
  });
}

export function resolveReport(id, action = 'dismissed') {
  const report = (state.reports || []).find((item) => item.id === id);
  if (!report) return false;
  report.resolved = true;
  report.action = action;
  report.resolvedAt = new Date().toISOString();
  addAudit('report_resolve', `檢舉結案：${action}`, { type: 'report', id });
  persist();
  return true;
}

export function rejectNote(id, reason = '') {
  const note = getNote(id);
  if (!note) return false;
  note.status = 'rejected';
  note.moderation = {
    ...(note.moderation || {}),
    decision: 'reject',
    reviewedAt: new Date().toISOString(),
    reviewedBy: state.user?.id || 'demo-admin',
    rejectReason: String(reason || '').slice(0, 120) || '未通過內容審核',
  };
  closeReportsFor(id, 'rejected');
  addAudit('note_reject', `退回留言：${reason || '未填原因'}`, { type: 'note', id });
  trackEvent('note_reject', { noteId: id });
  persist();
  return true;
}

export function quarantineNote(id, reason = '') {
  const note = getNote(id);
  if (!note) return false;
  note.status = 'quarantined';
  note.moderation = {
    ...(note.moderation || {}),
    decision: 'quarantine',
    quarantinedAt: new Date().toISOString(),
    quarantineReason: String(reason || '').slice(0, 120) || '管理員暫停公開',
  };
  addAudit('note_quarantine', `隔離留言：${reason || '未填原因'}`, { type: 'note', id });
  trackEvent('note_quarantine', { noteId: id });
  persist();
  return true;
}

export function restoreNote(id) {
  const note = getNote(id);
  if (!note) return false;
  note.status = 'approved';
  note.moderation = {
    ...(note.moderation || {}),
    decision: 'allow',
    reviewedAt: new Date().toISOString(),
    reviewedBy: state.user?.id || 'demo-admin',
  };
  closeReportsFor(id, 'restored');
  addAudit('note_restore', '恢復留言上架', { type: 'note', id });
  persist();
  return true;
}

export function removeNote(id) {
  const note = getNote(id);
  if (!note) return false;
  closeReportsFor(id, 'removed');
  state.notes = state.notes.filter((n) => n.id !== id);
  addAudit('note_remove', `刪除留言：${note.text.slice(0, 24)}`, { type: 'note', id });
  trackEvent('note_remove', { noteId: id });
  persist();
  return true;
}

/* ---------- 停權與申訴 ---------- */

export function suspendUser(userId, { reason = '', days = 7, noteId = null } = {}) {
  if (!userId) return { ok: false, reason: '找不到使用者' };
  const until = days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null;
  const sanction = {
    id: uid('sn'),
    userId,
    noteId,
    reason: String(reason || '違反校園社群規範').slice(0, 120),
    createdAt: new Date().toISOString(),
    until,
    active: true,
    by: state.user?.id || 'demo-admin',
  };
  state.sanctions.unshift(sanction);
  addAudit('sanction_create', `暫停發言 ${days} 天：${sanction.reason}`, { type: 'user', id: userId }, { noteId });
  trackEvent('sanction_create', { userId, days });
  if (state.user?.id === userId) {
    notify({
      emoji: '⏸️',
      title: '帳號暫時停止發言（示範）',
      body: `${sanction.reason}。可到留言詳情提出申訴，或由管理員解除。`,
    });
  }
  persist();
  return { ok: true, sanction };
}

export function liftSanction(id) {
  const sanction = (state.sanctions || []).find((item) => item.id === id);
  if (!sanction) return false;
  sanction.active = false;
  sanction.liftedAt = new Date().toISOString();
  addAudit('sanction_lift', '解除停權', { type: 'user', id: sanction.userId });
  trackEvent('sanction_lift', { userId: sanction.userId });
  persist();
  return true;
}

export function sanctionsList() {
  return (state.sanctions || []).slice();
}

export function createAppeal(noteId, reason) {
  const user = state.user;
  const note = getNote(noteId);
  if (!user || !note) return { ok: false, reason: '找不到留言' };
  if (note.author.id !== user.id) return { ok: false, reason: '只能針對自己的留言提出申訴' };
  if (state.appeals.some((appeal) => appeal.noteId === noteId && appeal.status === 'pending')) {
    return { ok: false, reason: '這則留言的申訴正在處理中' };
  }
  if (!['rejected', 'quarantined'].includes(note.status)) {
    return { ok: false, reason: '只有被退回或隔離的留言可以申訴' };
  }
  const appeal = {
    id: uid('ap'),
    noteId,
    userId: user.id,
    reason: String(reason || '').trim().slice(0, 200) || '請重新審視這則留言',
    status: 'pending',
    createdAt: new Date().toISOString(),
    resolvedAt: null,
    resolution: '',
  };
  state.appeals.unshift(appeal);
  addAudit('appeal_create', `提出申訴：${appeal.reason}`, { type: 'note', id: noteId });
  trackEvent('appeal_create', { noteId });
  notify({
    emoji: '📮',
    title: '申訴已送出（示範）',
    body: '管理員會重新檢視這則留言，結果會更新在留言詳情。',
  });
  persist();
  return { ok: true, appeal };
}

export function appealsQueue() {
  return (state.appeals || []).map((appeal) => ({
    ...appeal,
    note: getNote(appeal.noteId) || null,
  }));
}

export function appealFor(noteId) {
  return (state.appeals || []).find((appeal) => appeal.noteId === noteId) || null;
}

export function resolveAppeal(id, action = 'rejected') {
  const appeal = (state.appeals || []).find((item) => item.id === id);
  if (!appeal || appeal.status !== 'pending') return false;
  appeal.status = action === 'accepted' ? 'accepted' : 'rejected';
  appeal.resolvedAt = new Date().toISOString();
  appeal.resolution = action === 'accepted' ? '申訴成立，留言已恢復' : '申訴未成立';
  if (action === 'accepted') {
    restoreNote(appeal.noteId);
  }
  addAudit('appeal_resolve', appeal.resolution, { type: 'note', id: appeal.noteId });
  trackEvent('appeal_resolve', { noteId: appeal.noteId, action });
  persist();
  return true;
}

export function adminStats() {
  return {
    pending: pendingNotes().length,
    reports: reportsQueue().length,
    rejected: rejectedNotes().length,
    quarantined: quarantinedNotes().length,
    flagged: flaggedNotes().length,
    appeals: appealsQueue().filter((appeal) => appeal.status === 'pending').length,
    suspended: (state.sanctions || []).filter((item) => item.active).length,
    leads: (state.leads || []).length,
    notes: state.notes.length,
  };
}

/* ---------- 合作洽詢與名單流程（示範） ---------- */

export function addLead({ brand, contact, goal = '', packageId = '' }) {
  const cleanBrand = String(brand || '').trim().slice(0, 60);
  const cleanContact = String(contact || '').trim().slice(0, 80);
  if (!cleanBrand || !cleanContact) return { ok: false, reason: '請填寫品牌與聯絡方式' };
  const lead = {
    id: uid('lead'),
    brand: cleanBrand,
    contact: cleanContact,
    goal: String(goal || '').trim().slice(0, 200),
    packageId,
    stage: 'new',
    stageNote: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.leads.unshift(lead);
  addAudit('lead_create', `新合作洽詢：${cleanBrand}`, { type: 'lead', id: lead.id });
  trackEvent('lead_create', { packageId });
  notify({
    emoji: '🤝',
    title: '新的合作洽詢（示範）',
    body: `${cleanBrand} 對「${packageId || '校園合作'}」有興趣，資料已存在本機供展示。`,
  });
  persist();
  return { ok: true, lead };
}

export function leads() {
  return (state.leads || []).slice();
}

export function leadFunnel() {
  return LEAD_STAGES.map((stage) => ({
    ...stage,
    count: (state.leads || []).filter((lead) => (lead.stage || 'new') === stage.id).length,
  }));
}

export function updateLeadStage(id, stage, stageNote = '') {
  const lead = (state.leads || []).find((item) => item.id === id);
  if (!lead || !['new', 'contacted', 'proposal', 'won', 'lost'].includes(stage)) return false;
  lead.stage = stage;
  lead.stageNote = String(stageNote || '').slice(0, 160);
  lead.updatedAt = new Date().toISOString();
  addAudit('lead_stage', `${lead.brand} → ${leadStageOf(stage).label}`, { type: 'lead', id });
  trackEvent('lead_stage', { stage });
  persist();
  return true;
}


/* ---------- 本機事件與可驗證數據 ---------- */

export function trackEvent(name, meta = {}) {
  if (!name) return null;
  if (!state.analytics) state.analytics = freshAnalytics();
  const event = {
    id: uid('ev'),
    name,
    at: new Date().toISOString(),
    meta: meta && typeof meta === 'object' ? meta : {},
  };
  state.analytics.events.push(event);
  if (state.analytics.events.length > ANALYTICS_CAP) {
    state.analytics.events = state.analytics.events.slice(-ANALYTICS_CAP);
  }
  state.analytics.sessions = state.analytics.sessions || { count: 1 };
  state.analytics.sessions.lastAt = event.at;
  /* 事件本身只寫本機，避免每個頁面瀏覽都觸發雲端上傳。 */
  persistLocal();
  return event;
}

function dayKeyOf(iso) {
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? dateKey(d) : '';
}

export function analyticsEvents(limit = 50) {
  const events = state.analytics?.events || [];
  return events.slice(-limit).reverse();
}

export function eventCount(name) {
  return (state.analytics?.events || []).filter((event) => event.name === name).length;
}

export function analyticsSummary(days = 7) {
  const safeDays = Math.min(30, Math.max(1, Math.round(Number(days) || 7)));
  const since = Date.now() - safeDays * 86400000;
  const all = state.analytics?.events || [];
  const recent = all.filter((event) => new Date(event.at).getTime() >= since);
  const counts = {};
  recent.forEach((event) => { counts[event.name] = (counts[event.name] || 0) + 1; });

  const daily = [];
  for (let i = safeDays - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    daily.push({ date: dateKey(d), label: `${d.getMonth() + 1}/${d.getDate()}`, count: 0, claims: 0, redemptions: 0 });
  }
  const byDate = Object.fromEntries(daily.map((row) => [row.date, row]));
  recent.forEach((event) => {
    const row = byDate[dayKeyOf(event.at)];
    if (!row) return;
    row.count += 1;
    if (event.name === 'coupon_claim') row.claims += 1;
    if (event.name === 'coupon_redeem') row.redemptions += 1;
  });

  const claims = state.couponClaims || [];
  const redemptions = state.redemptions || [];
  const views = eventCount('coupon_view');
  const maxDaily = Math.max(1, ...daily.map((row) => row.count));

  return {
    days: safeDays,
    total: recent.length,
    counts,
    daily,
    maxDaily,
    today: recent.filter((event) => dayKeyOf(event.at) === todayKey()).length,
    lastAt: all.length ? all[all.length - 1].at : null,
    funnel: {
      views,
      claims: claims.length,
      redemptions: redemptions.length,
      claimRate: views ? Math.round((claims.length / views) * 100) : 0,
      redeemRate: claims.length ? Math.round((redemptions.length / claims.length) * 100) : 0,
    },
    sessions: state.analytics?.sessions || { count: 0 },
  };
}

/* ---------- 優惠券與商業閉環 ---------- */

function commerceAllowed() {
  return roleCan(currentDemoRole(), 'commerce');
}

function claimCodeFor(coupon) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const base = String(coupon.code || 'NUTN').toUpperCase().replace(/\s+/g, '-');
  return `${base}-${suffix}`;
}

export function couponById(id) {
  return (state.coupons || []).find((coupon) => coupon.id === id) || null;
}

export function couponsFor(sponsorId) {
  return (state.coupons || []).filter((coupon) => !sponsorId || coupon.sponsorId === sponsorId);
}

export function activeCoupons() {
  return (state.coupons || []).filter((coupon) => coupon.active);
}

export function couponClaimCount(couponId) {
  return (state.couponClaims || []).filter((claim) => claim.couponId === couponId).length;
}

export function couponStats(couponId) {
  const coupon = couponById(couponId);
  if (!coupon) return null;
  const claims = (state.couponClaims || []).filter((claim) => claim.couponId === couponId);
  const redeemed = claims.filter((claim) => claim.status === 'redeemed').length;
  const quota = Number(coupon.quota) || 0;
  return {
    claims: claims.length,
    redeemed,
    remaining: quota ? Math.max(0, quota - claims.length) : null,
    quota: quota || null,
  };
}

export function claimCoupon(couponId) {
  const user = state.user;
  const coupon = couponById(couponId);
  if (!user) return { ok: false, reason: '請先登入' };
  if (!coupon) return { ok: false, reason: '找不到這張優惠券' };
  if (!coupon.active) return { ok: false, reason: '這張優惠券已停用' };

  const existing = (state.couponClaims || []).find(
    (claim) => claim.couponId === couponId && claim.userId === user.id && claim.status !== 'expired',
  );
  if (existing) {
    return {
      ok: false,
      already: true,
      reason: existing.status === 'redeemed' ? '你已經使用過這張優惠券' : '你已經領取過這張優惠券',
      claim: existing,
    };
  }

  const stats = couponStats(couponId);
  if (stats?.remaining === 0) return { ok: false, reason: '這張優惠券已領取完畢' };

  const claim = {
    id: uid('cl'),
    couponId,
    sponsorId: coupon.sponsorId,
    userId: user.id,
    userName: user.nickname,
    couponTitle: coupon.title,
    reward: coupon.reward,
    code: claimCodeFor(coupon),
    claimedAt: new Date().toISOString(),
    status: 'claimed',
    redeemedAt: null,
    redemptionId: null,
  };
  state.couponClaims.unshift(claim);
  trackEvent('coupon_claim', { couponId, sponsorId: coupon.sponsorId });
  addAudit('coupon_claim', `領取優惠券：${coupon.title}`, { type: 'coupon', id: couponId });
  notify({
    emoji: coupon.emoji || '🎟️',
    title: `已領取「${coupon.title}」`,
    body: '到店出示「我的優惠券」中的核銷碼，由店家確認後完成折抵。',
  });
  persist();
  return { ok: true, claim };
}

export function myCouponClaims() {
  const userId = state.user?.id;
  if (!userId) return [];
  return (state.couponClaims || [])
    .filter((claim) => claim.userId === userId)
    .map((claim) => ({
      ...claim,
      coupon: couponById(claim.couponId),
    }))
    .sort((a, b) => new Date(b.claimedAt) - new Date(a.claimedAt));
}

export function couponClaimByCode(code) {
  const value = String(code || '').trim().toLowerCase();
  if (!value) return null;
  const exact = (state.couponClaims || []).find((claim) => claim.code.toLowerCase() === value);
  if (exact) return exact;
  /* 容錯：若輸入的是活動代碼，且該券只有一筆未核銷紀錄，就直接對應。 */
  const coupon = (state.coupons || []).find((item) => String(item.code).toLowerCase() === value);
  if (!coupon) return null;
  const open = (state.couponClaims || []).filter(
    (claim) => claim.couponId === coupon.id && claim.status === 'claimed',
  );
  return open.length === 1 ? open[0] : null;
}

export function redeemCoupon(code, { amount = 0, sponsorId = null } = {}) {
  if (!commerceAllowed()) {
    return { ok: false, permission: true, reason: '目前示範身分沒有核銷權限，請切換為合作商家或平台管理員。' };
  }
  const claim = couponClaimByCode(code);
  if (!claim) return { ok: false, reason: '找不到這個核銷碼，請確認是否輸入完整。' };
  if (sponsorId && claim.sponsorId !== sponsorId && currentDemoRole() !== 'admin') {
    return { ok: false, reason: '這張優惠券不屬於目前選擇的商家。' };
  }
  if (claim.status === 'redeemed') return { ok: false, reason: '這張優惠券已經核銷過了。', claim };
  if (claim.status !== 'claimed') return { ok: false, reason: '這張優惠券目前無法核銷。' };

  const coupon = couponById(claim.couponId);
  const cleanAmount = Math.max(0, Math.round(Number(amount) || 0));
  const redemption = {
    id: uid('rd'),
    claimId: claim.id,
    couponId: claim.couponId,
    couponTitle: coupon?.title || claim.couponTitle || '優惠券',
    sponsorId: claim.sponsorId,
    userId: claim.userId,
    userName: claim.userName,
    code: claim.code,
    amount: cleanAmount,
    at: new Date().toISOString(),
    by: state.user?.id || 'demo-merchant',
  };
  claim.status = 'redeemed';
  claim.redeemedAt = redemption.at;
  claim.redemptionId = redemption.id;
  state.redemptions.unshift(redemption);
  trackEvent('coupon_redeem', { couponId: claim.couponId, sponsorId: claim.sponsorId, amount: cleanAmount });
  addAudit('coupon_redeem', `核銷 ${redemption.couponTitle}（NT$${cleanAmount}）`, { type: 'coupon', id: claim.couponId });
  notify({
    emoji: '✅',
    title: `優惠券已核銷：${redemption.couponTitle}`,
    body: `核銷碼 ${claim.code} · 金額 NT$${cleanAmount}。此紀錄可用於商家成效報表。`,
  });
  persist();
  return { ok: true, claim, redemption };
}

export function couponMetrics(couponId) {
  const claims = (state.couponClaims || []).filter((claim) => claim.couponId === couponId);
  const redemptions = (state.redemptions || []).filter((redemption) => redemption.couponId === couponId);
  return {
    claims: claims.length,
    redemptions: redemptions.length,
    revenue: redemptions.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
  };
}

export function merchantMetrics(sponsorId) {
  const baseline = MERCHANT_BASELINE[sponsorId] || { views: 0, claims: 0, redemptions: 0, revenue: 0 };
  const views = (state.analytics?.events || []).filter(
    (event) => event.name === 'coupon_view' && event.meta?.sponsorId === sponsorId,
  ).length;
  const claims = (state.couponClaims || []).filter((claim) => claim.sponsorId === sponsorId);
  const redemptions = (state.redemptions || []).filter((redemption) => redemption.sponsorId === sponsorId);
  const liveRevenue = redemptions.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const roi = getRoiSettings(sponsorId);
  return {
    baseline,
    live: {
      views,
      claims: claims.length,
      redemptions: redemptions.length,
      revenue: liveRevenue,
      claimRate: views ? Math.round((claims.length / views) * 100) : 0,
      redeemRate: claims.length ? Math.round((redemptions.length / claims.length) * 100) : 0,
    },
    roi,
    coupons: couponsFor(sponsorId),
    claims,
    redemptions,
  };
}

export function merchantCouponList(sponsorId) {
  return couponsFor(sponsorId).map((coupon) => ({
    ...coupon,
    stats: couponStats(coupon.id),
    metrics: couponMetrics(coupon.id),
  }));
}

export function createCoupon({ sponsorId, title, description = '', reward = '', code, quota = 100, emoji = '🎟️' }) {
  if (!commerceAllowed()) {
    return { ok: false, permission: true, reason: '目前示範身分沒有建立優惠券的權限。' };
  }
  const cleanTitle = String(title || '').trim().slice(0, 40);
  const cleanCode = String(code || '').trim().toUpperCase().replace(/\s+/g, '-').slice(0, 32);
  if (!sponsorId) return { ok: false, reason: '請選擇商家' };
  if (!cleanTitle) return { ok: false, reason: '請填寫優惠名稱' };
  if (!cleanCode) return { ok: false, reason: '請填寫核銷代碼' };
  if ((state.coupons || []).some((coupon) => String(coupon.code).toUpperCase() === cleanCode)) {
    return { ok: false, reason: '這個核銷代碼已經有人使用' };
  }
  const coupon = {
    id: uid('cp'),
    sponsorId,
    title: cleanTitle,
    description: String(description || '').trim().slice(0, 160),
    reward: String(reward || cleanTitle).trim().slice(0, 40),
    code: cleanCode,
    emoji,
    quota: Math.min(9999, Math.max(1, Math.round(Number(quota) || 100))),
    active: true,
    createdAt: new Date().toISOString(),
    demo: true,
  };
  state.coupons.unshift(coupon);
  addAudit('coupon_create', `建立優惠券：${cleanTitle}`, { type: 'coupon', id: coupon.id });
  trackEvent('coupon_create', { sponsorId });
  persist();
  return { ok: true, coupon };
}

export function toggleCoupon(id) {
  if (!commerceAllowed()) return { ok: false, permission: true, reason: '目前示範身分沒有管理優惠券的權限。' };
  const coupon = couponById(id);
  if (!coupon) return { ok: false, reason: '找不到優惠券' };
  coupon.active = !coupon.active;
  addAudit(coupon.active ? 'coupon_enable' : 'coupon_disable', `${coupon.active ? '啟用' : '停用'}優惠券：${coupon.title}`, { type: 'coupon', id });
  trackEvent(coupon.active ? 'coupon_enable' : 'coupon_disable', { sponsorId: coupon.sponsorId });
  persist();
  return { ok: true, coupon };
}

export function getRoiSettings(sponsorId) {
  const saved = state.roiSettings?.[sponsorId] || {};
  return {
    budget: Math.min(30000, Math.max(1500, Number(saved.budget) || 5000)),
    ticket: Math.min(5000, Math.max(30, Number(saved.ticket) || 180)),
    rate: Math.min(40, Math.max(1, Number(saved.rate) || 6)),
  };
}

export function saveRoiSettings(sponsorId, patch) {
  if (!sponsorId) return null;
  if (!state.roiSettings) state.roiSettings = {};
  const current = getRoiSettings(sponsorId);
  const next = {
    budget: Math.min(30000, Math.max(1500, Number(patch.budget) || current.budget)),
    ticket: Math.min(5000, Math.max(30, Number(patch.ticket) || current.ticket)),
    rate: Math.min(40, Math.max(1, Number(patch.rate) || current.rate)),
  };
  state.roiSettings[sponsorId] = next;
  addAudit('roi_save', `更新 ROI 參數：預算 NT$${next.budget}`, { type: 'sponsor', id: sponsorId });
  persist();
  return next;
}

export function redemptionsFor(sponsorId) {
  return (state.redemptions || [])
    .filter((redemption) => !sponsorId || redemption.sponsorId === sponsorId)
    .slice();
}

export function claimsForSponsor(sponsorId) {
  return (state.couponClaims || [])
    .filter((claim) => !sponsorId || claim.sponsorId === sponsorId)
    .slice();
}

/* ---------- 排行與徽章 ---------- */

export function leaderboard() {
  const user = state.user;
  let mine = null;
  if (user) {
    const stats = statsForUser();
    mine = {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      score: Math.round((user.xp || 0) + stats.notes * 20 + stats.likes * 8 + stats.replies * 5 + stats.checkins * 10 + state.gameBest * 0.2),
      me: true,
    };
  }
  const base = LEADERBOARD_BASE.map((row) => ({
    ...row,
    nickname: SEED_USERS[row.id]?.nickname || '南大同學',
    avatar: SEED_USERS[row.id]?.avatar || DEFAULT_AVATAR,
    me: false,
  }));
  const all = [...base, ...(mine ? [mine] : [])].sort((a, b) => b.score - a.score);
  const top = all.slice(0, 10);
  if (mine && !top.some((row) => row.me)) top.push(mine);
  return top.map((row, index) => ({ ...row, rank: all.findIndex((x) => x.id === row.id) + 1 || index + 1 }));
}

export function badgesForUser() {
  const user = state.user;
  if (!user) return BADGES.map((b) => ({ ...b, unlocked: false }));
  const stats = statsForUser();
  const uniqueSpots = new Set();
  Object.values(state.checkinLog || {}).forEach((day) => {
    Object.keys(day || {}).forEach((spotId) => uniqueSpots.add(spotId));
  });
  const unlockedMap = {
    'first-note': stats.notes >= 1,
    liked10: stats.likes >= 10,
    streak3: stats.streak >= 3,
    explorer: uniqueSpots.size >= 3,
    gamer: state.gameBest >= 300,
  };
  return BADGES.map((b) => ({ ...b, unlocked: Boolean(unlockedMap[b.id]) }));
}

/* ---------- 遊戲與統計 ---------- */

export function recordGame(score) {
  const safe = Math.max(0, Math.round(Number(score) || 0));
  const isBest = safe > state.gameBest;
  if (isBest) state.gameBest = safe;
  bumpMission('game');
  addXp(Math.max(1, Math.round(safe / 100)), '塗鴉躲貓貓');
  persist();
  return isBest;
}

export function resetDemo() {
  state = freshState();
  persist();
}

export function statsForUser() {
  const user = state.user;
  if (!user) {
    return {
      notes: 0, likes: 0, replies: 0, saved: 0, checkins: 0, todayCheckins: 0,
      xp: 0, streak: 0, level: 1, toNext: 100,
    };
  }
  const mine = state.notes.filter((n) => n.author.id === user.id);
  const uniqueSpots = new Set();
  Object.values(state.checkinLog || {}).forEach((day) => {
    Object.keys(day || {}).forEach((spotId) => uniqueSpots.add(spotId));
  });
  const info = levelInfo(user.xp || 0);
  return {
    notes: mine.length,
    likes: mine.reduce((sum, n) => sum + n.likedBy.length, 0),
    replies: state.notes.reduce((sum, n) => sum + n.replies.filter((r) => r.author.id === user.id).length, 0),
    saved: (user.savedNoteIds || []).length,
    checkins: uniqueSpots.size,
    todayCheckins: Object.keys(getCheckin().spots).length,
    xp: user.xp || 0,
    streak: streakCount(),
    level: info.level,
    toNext: info.toNext,
  };
}

export function exportData() {
  return JSON.stringify({ exportedAt: new Date().toISOString(), ...state }, null, 2);
}
