/* 本機示範資料層 v2。以 localStorage 模擬 Firebase；之後可替換為 Firestore 實作。 */

import { DEFAULT_AVATAR } from './avatar.js';
import { DEFAULT_HOME, placeLabel } from './map.js';
import {
  BADGES,
  LEADERBOARD_BASE,
  MISSIONS,
  SEED_USERS,
  categoryOf,
  pollOfDay,
  seedCheckins,
  seedEvents,
  seedNotifications,
  seedReports,
} from './data.js';

const STORAGE_KEY = 'nutn-avatar:web:v3';
const LEGACY_KEYS = ['nutn-avatar:web:v2', 'nutn-avatar:web:v1'];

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

function freshState() {
  return {
    version: 3,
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
  };
}

let state = freshState();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* 私密模式或額度不足時，僅保留記憶體狀態 */
  }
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
    ...note,
    likedBy: Array.isArray(note.likedBy) ? note.likedBy : [],
    replies: Array.isArray(note.replies) ? note.replies : [],
    tags: Array.isArray(note.tags) ? note.tags : [],
  };
}

function hydrate(parsed) {
  state = {
    version: 3,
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
    leads: Array.isArray(parsed.leads) ? parsed.leads : [],
    seenBadges: Array.isArray(parsed.seenBadges) ? parsed.seenBadges : null,
  };
  if (!Array.isArray(state.seenBadges)) {
    state.seenBadges = badgesForUser().filter((badge) => badge.unlocked).map((badge) => badge.id);
  }
}

export function init() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.notes)) {
        hydrate(parsed);
        persist();
        return;
      }
    }
    for (const key of LEGACY_KEYS) {
      const legacy = localStorage.getItem(key);
      if (!legacy) continue;
      const parsed = JSON.parse(legacy);
      if (parsed && Array.isArray(parsed.notes)) {
        hydrate(parsed);
        persist();
        return;
      }
    }
  } catch {
    state = freshState();
  }
}

export const getState = () => state;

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
  if (!state.user) throw new Error('尚未登入');
  const cat = categoryOf(category);
  const note = {
    id: uid('note'),
    author: {
      id: state.user.id,
      nickname: state.user.nickname,
      avatar: state.user.avatar,
    },
    text: String(text).trim(),
    x,
    y,
    place: place || placeLabel(x, y),
    createdAt: new Date().toISOString(),
    likedBy: [],
    replies: [],
    status: 'pending',
    category: cat.id === 'all' ? 'info' : cat.id,
    tags: normalizeTags(tags),
    anonymous: Boolean(anonymous),
  };
  state.notes.unshift(note);
  bumpMission('note');
  persist();
  emitAchievements();
  return note;
}

export function approveNote(id) {
  const note = getNote(id);
  if (!note) return;
  note.status = 'approved';
  persist();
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
  if (!note || !user || !String(text).trim()) return null;
  const item = {
    id: uid('r'),
    author: { id: user.id, nickname: user.nickname, avatar: user.avatar },
    text: String(text).trim(),
    createdAt: new Date().toISOString(),
  };
  note.replies.push(item);
  bumpMission('reply');
  persist();
  return item;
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

/* ---------- 檢舉 ---------- */

export function reportNote(noteId, reason) {
  const user = state.user;
  const note = getNote(noteId);
  if (!user || !note) return { ok: false, reason: '找不到留言' };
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
  persist();
  return { ok: true };
}

/* ---------- 內容治理（示範後台） ---------- */

export function pendingNotes() {
  return state.notes.filter((note) => note.status === 'pending');
}

export function rejectedNotes() {
  return state.notes.filter((note) => note.status === 'rejected');
}

export function reportsQueue() {
  return (state.reports || [])
    .filter((report) => !report.resolved)
    .map((report) => ({ ...report, note: getNote(report.noteId) || null }));
}

export function resolveReport(id, action = 'dismissed') {
  const report = (state.reports || []).find((item) => item.id === id);
  if (!report) return false;
  report.resolved = true;
  report.action = action;
  report.resolvedAt = new Date().toISOString();
  persist();
  return true;
}

export function rejectNote(id) {
  const note = getNote(id);
  if (!note) return false;
  note.status = 'rejected';
  (state.reports || []).forEach((report) => {
    if (report.noteId === id && !report.resolved) {
      report.resolved = true;
      report.action = 'rejected';
      report.resolvedAt = new Date().toISOString();
    }
  });
  persist();
  return true;
}

export function removeNote(id) {
  const note = getNote(id);
  if (!note) return false;
  deleteNote(id);
  (state.reports || []).forEach((report) => {
    if (report.noteId === id && !report.resolved) {
      report.resolved = true;
      report.action = 'removed';
      report.resolvedAt = new Date().toISOString();
    }
  });
  persist();
  return true;
}

export function adminStats() {
  return {
    pending: pendingNotes().length,
    reports: reportsQueue().length,
    rejected: rejectedNotes().length,
    leads: (state.leads || []).length,
    notes: state.notes.length,
  };
}

/* ---------- 合作洽詢（示範） ---------- */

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
    createdAt: new Date().toISOString(),
  };
  state.leads.unshift(lead);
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
