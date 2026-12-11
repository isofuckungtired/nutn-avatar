/* 本機示範資料層。以 localStorage 模擬 Firebase；之後可替換為 Firestore 實作。 */

import { DEFAULT_AVATAR } from './avatar.js';
import { DEFAULT_HOME, placeLabel } from './map.js';

const STORAGE_KEY = 'nutn-avatar:web:v1';
const SEED_VERSION = 1;

const uid = (prefix = 'n') =>
  (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const SEED_USERS = {
  u1: { nickname: '小南', avatar: { ...DEFAULT_AVATAR, skin: '#f2c9a8', hair: '#26262e', outfit: '#7c5cff', accent: '#22d3ee', hairStyle: 'bangs', outfitStyle: 'hoodie', accessory: 'glasses' } },
  u2: { nickname: '阿勃勒', avatar: { ...DEFAULT_AVATAR, skin: '#e0aa82', hair: '#4a332a', outfit: '#f59e0b', accent: '#facc15', hairStyle: 'bun', outfitStyle: 'shirt', accessory: 'scarf' } },
  u3: { nickname: '藍藍', avatar: { ...DEFAULT_AVATAR, skin: '#f7d9c4', hair: '#4c6ef5', outfit: '#22d3ee', accent: '#ffffff', hairStyle: 'twin', outfitStyle: 'tee', accessory: 'headphones' } },
  u4: { nickname: '柚子', avatar: { ...DEFAULT_AVATAR, skin: '#c08056', hair: '#26262e', outfit: '#34d399', accent: '#a3e635', hairStyle: 'short', outfitStyle: 'jacket', accessory: 'cap' } },
  u5: { nickname: 'Momo', avatar: { ...DEFAULT_AVATAR, skin: '#f7d9c4', hair: '#e85d75', outfit: '#fb7185', accent: '#f472b6', hairStyle: 'long', outfitStyle: 'tee', accessory: 'none' } },
  u6: { nickname: '阿哲', avatar: { ...DEFAULT_AVATAR, skin: '#d9a076', hair: '#4a332a', outfit: '#334155', accent: '#22d3ee', hairStyle: 'short', outfitStyle: 'shirt', accessory: 'glasses' } },
  u7: { nickname: 'Lily', avatar: { ...DEFAULT_AVATAR, skin: '#f7d9c4', hair: '#75512f', outfit: '#e2e8f0', accent: '#7c5cff', hairStyle: 'long', outfitStyle: 'shirt', accessory: 'scarf' } },
  u8: { nickname: '球球', avatar: { ...DEFAULT_AVATAR, skin: '#e0aa82', hair: '#d9b06c', outfit: '#fb923c', accent: '#ffffff', hairStyle: 'bun', outfitStyle: 'hoodie', accessory: 'cap' } },
};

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
    },
    {
      author: 'u5', text: '期末考加油！操場的夕陽很療癒 🌇', x: 40, y: 82, h: 5,
      likes: ['u1', 'u3', 'u4', 'u6'], replies: [],
    },
    {
      author: 'u3', text: '活動中心今晚社團成發，免費入場～', x: 80, y: 33.5, h: 1,
      likes: ['u1', 'u5'], replies: [['u7', '幾點開始？', 0.8], ['u3', '19:00 喔，一起來！', 0.6]],
    },
    {
      author: 'u6', text: '紅樓旁邊的老榕樹下很適合發呆。', x: 57, y: 43, h: 8,
      likes: ['u4'], replies: [],
    },
    {
      author: 'u2', text: '午餐吃什麼？學餐咖哩飯推推 🍛', x: 64, y: 19, h: 3,
      likes: ['u4', 'u8'], replies: [['u8', '咖哩加蛋必點', 2]],
    },
    {
      author: 'u4', text: '有人在操場撿到學生證嗎？名字是陳同學，撿到麻煩留言！', x: 45, y: 80, h: 1.4,
      likes: ['u1'], replies: [],
    },
    {
      author: 'u8', text: '一起練舞的夥伴招募中，晚上活動中心前見 💃', x: 78, y: 36, h: 6,
      likes: ['u3', 'u5', 'u7'], replies: [['u5', '+1 我去看看', 4]],
    },
    {
      author: 'u7', text: '圖書館三樓靠窗位超讚，可以看到整排樹。', x: 14, y: 40, h: 12,
      likes: ['u1', 'u2'], replies: [],
    },
    {
      author: 'u1', text: '今天在校門口看到超可愛的校狗 🐶', x: 52, y: 92, h: 0.5,
      likes: ['u2', 'u3', 'u4', 'u5'], replies: [['u4', '是那隻黃色的嗎！', 0.3]],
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
    status: 'approved',
    seed: true,
  }));
}

function freshState() {
  return {
    version: SEED_VERSION,
    user: null,
    notes: seedNotes(),
    gameBest: 0,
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

export function init() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.notes)) {
        state = { gameBest: 0, ...parsed };
        state.notes = state.notes.map((n) => ({
          status: 'approved',
          likedBy: [],
          replies: [],
          ...n,
        }));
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

export function createUser({ email, nickname, avatar }) {
  state.user = {
    id: uid('u'),
    email: email || null,
    nickname,
    avatar: { ...DEFAULT_AVATAR, ...avatar },
    home: { ...DEFAULT_HOME },
    createdAt: new Date().toISOString(),
  };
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

export function getNote(id) {
  return state.notes.find((n) => n.id === id) || null;
}

export function visibleNotes() {
  return state.notes.filter((n) => n.status === 'approved' || n.author.id === state.user?.id);
}

export function approvedNotes() {
  return state.notes.filter((n) => n.status === 'approved');
}

export function addNote({ text, x, y, place }) {
  if (!state.user) throw new Error('尚未登入');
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
  };
  state.notes.unshift(note);
  persist();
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
  persist();
  return item;
}

export function recordGame(score) {
  if (score > state.gameBest) {
    state.gameBest = score;
    persist();
    return true;
  }
  return false;
}

export function resetDemo() {
  state = freshState();
  persist();
}

export function statsForUser() {
  const user = state.user;
  if (!user) return { notes: 0, likes: 0, replies: 0 };
  const mine = state.notes.filter((n) => n.author.id === user.id);
  return {
    notes: mine.length,
    likes: mine.reduce((sum, n) => sum + n.likedBy.length, 0),
    replies: state.notes.reduce((sum, n) => sum + n.replies.filter((r) => r.author.id === user.id).length, 0),
  };
}

export function exportData() {
  return JSON.stringify({ exportedAt: new Date().toISOString(), ...state }, null, 2);
}
