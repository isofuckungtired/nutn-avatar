import { DEFAULT_AVATAR } from './avatar.js';

/* 校園內容分類 */
export const CATEGORIES = [
  { id: 'all', label: '全部', emoji: '✨' },
  { id: 'info', label: '校園情報', emoji: '📢' },
  { id: 'food', label: '美食', emoji: '🍜' },
  { id: 'study', label: '讀書', emoji: '📚' },
  { id: 'club', label: '社團', emoji: '🎪' },
  { id: 'lost', label: '失物', emoji: '🔍' },
  { id: 'mood', label: '心情', emoji: '💬' },
  { id: 'event', label: '活動', emoji: '📅' },
];

export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[1];

/* 簽到地點（與抽象地圖座標對應） */
export const SPOTS = [
  { id: 'library', name: '圖書館', emoji: '📚', x: 20, y: 33 },
  { id: 'track', name: '操場', emoji: '🏃', x: 38, y: 76 },
  { id: 'cafeteria', name: '學餐', emoji: '🍜', x: 66, y: 12 },
  { id: 'activity', name: '活動中心', emoji: '🎪', x: 80, y: 26 },
  { id: 'red', name: '紅樓', emoji: '🏛️', x: 47, y: 33 },
  { id: 'gate', name: '大門', emoji: '🚪', x: 50, y: 93 },
];

export const SPOT_STATUS = [
  { id: 'quiet', label: '安靜', emoji: '🤫', tone: 'ok' },
  { id: 'normal', label: '普通', emoji: '🙂', tone: 'brand' },
  { id: 'busy', label: '熱鬧', emoji: '🔥', tone: 'warn' },
];

export const statusOf = (id) => SPOT_STATUS.find((s) => s.id === id) || SPOT_STATUS[1];

/* 每日任務 */
export const MISSIONS = [
  { id: 'note', label: '發布 1 則校園留言', emoji: '✍️', target: 1, xp: 30 },
  { id: 'reply', label: '回覆 2 則留言', emoji: '💬', target: 2, xp: 20 },
  { id: 'checkin', label: '簽到 1 個校園地點', emoji: '📍', target: 1, xp: 15 },
  { id: 'game', label: '玩 1 局塗鴉躲貓貓', emoji: '🎮', target: 1, xp: 10 },
];

/* 徽章（依行為自動解鎖） */
export const BADGES = [
  { id: 'first-note', name: '初次發聲', emoji: '📣', desc: '發布第一則留言' },
  { id: 'liked10', name: '人氣王', emoji: '🔥', desc: '累積 10 個讚' },
  { id: 'streak3', name: '校園常客', emoji: '📅', desc: '連續活躍 3 天' },
  { id: 'explorer', name: '探險家', emoji: '🧭', desc: '在 3 個地點簽到' },
  { id: 'gamer', name: '躲貓貓高手', emoji: '🎨', desc: '小遊戲得分 300+' },
];

/* 種子使用者（也用於排行榜） */
export const SEED_USERS = {
  u1: { nickname: '小南', avatar: { ...DEFAULT_AVATAR, skin: '#f2c9a8', hair: '#26262e', outfit: '#7c5cff', accent: '#22d3ee', hairStyle: 'bangs', outfitStyle: 'hoodie', accessory: 'glasses' } },
  u2: { nickname: '阿勃勒', avatar: { ...DEFAULT_AVATAR, skin: '#e0aa82', hair: '#4a332a', outfit: '#f59e0b', accent: '#facc15', hairStyle: 'bun', outfitStyle: 'shirt', accessory: 'scarf' } },
  u3: { nickname: '藍藍', avatar: { ...DEFAULT_AVATAR, skin: '#f7d9c4', hair: '#4c6ef5', outfit: '#22d3ee', accent: '#ffffff', hairStyle: 'twin', outfitStyle: 'tee', accessory: 'headphones' } },
  u4: { nickname: '柚子', avatar: { ...DEFAULT_AVATAR, skin: '#c08056', hair: '#26262e', outfit: '#34d399', accent: '#a3e635', hairStyle: 'short', outfitStyle: 'jacket', accessory: 'cap' } },
  u5: { nickname: 'Momo', avatar: { ...DEFAULT_AVATAR, skin: '#f7d9c4', hair: '#e85d75', outfit: '#fb7185', accent: '#f472b6', hairStyle: 'long', outfitStyle: 'tee', accessory: 'none' } },
  u6: { nickname: '阿哲', avatar: { ...DEFAULT_AVATAR, skin: '#d9a076', hair: '#4a332a', outfit: '#334155', accent: '#22d3ee', hairStyle: 'short', outfitStyle: 'shirt', accessory: 'glasses' } },
  u7: { nickname: 'Lily', avatar: { ...DEFAULT_AVATAR, skin: '#f7d9c4', hair: '#75512f', outfit: '#e2e8f0', accent: '#7c5cff', hairStyle: 'long', outfitStyle: 'shirt', accessory: 'scarf' } },
  u8: { nickname: '球球', avatar: { ...DEFAULT_AVATAR, skin: '#e0aa82', hair: '#d9b06c', outfit: '#fb923c', accent: '#ffffff', hairStyle: 'bun', outfitStyle: 'hoodie', accessory: 'cap' } },
};

export const LEADERBOARD_BASE = [
  { id: 'u3', score: 920 },
  { id: 'u1', score: 845 },
  { id: 'u8', score: 760 },
  { id: 'u5', score: 690 },
  { id: 'u2', score: 615 },
  { id: 'u7', score: 540 },
  { id: 'u4', score: 470 },
  { id: 'u6', score: 395 },
];

export const TRENDING = ['阿勃勒', '期末考', '揪團', '學餐', '校狗', '社團成發'];

/* 註冊時可選的興趣，用於首頁推薦與個人頁 */
export const INTERESTS = [
  { id: 'food', label: '美食', emoji: '🍜' },
  { id: 'club', label: '社團', emoji: '🎪' },
  { id: 'study', label: '讀書', emoji: '📚' },
  { id: 'sport', label: '運動', emoji: '🏃' },
  { id: 'photo', label: '攝影', emoji: '📷' },
  { id: 'music', label: '音樂', emoji: '🎧' },
  { id: 'lost', label: '失物互助', emoji: '🔍' },
  { id: 'info', label: '校園情報', emoji: '📢' },
  { id: 'game', label: '遊戲', emoji: '🎮' },
];

export const REPORT_REASONS = [
  '垃圾訊息或廣告',
  '不當或攻擊性內容',
  '洩漏個人資料',
  '與地點無關',
  '其他',
];

/* 合作商家（示範資料） */
export const SPONSORS = [
  {
    id: 'sp1', name: '阿勃勒咖啡', emoji: '☕', color: '#f59e0b',
    tagline: '圖書館旁 3 分鐘，唸書前先來一杯',
    offer: '出示南大分身，第二杯半價',
    address: '樹林街二段・圖書館側門',
    stats: { views: 1820, coupons: 143, rating: 4.8 },
  },
  {
    id: 'sp2', name: '學餐咖哩屋', emoji: '🍛', color: '#fb7185',
    tagline: '南大人的午餐定番，加蛋只要 10 元',
    offer: '本週出示 App 折 10 元',
    address: '學生活動中心 1F',
    stats: { views: 2460, coupons: 268, rating: 4.6 },
  },
  {
    id: 'sp3', name: '紅樓影印', emoji: '🖨️', color: '#22d3ee',
    tagline: '期末報告、論文裝訂，當天取件',
    offer: '裝訂 9 折・滿 300 元再送封面',
    address: '紅樓旁・行政大樓對面',
    stats: { views: 980, coupons: 86, rating: 4.9 },
  },
];

export const PACKAGES = [
  {
    id: 'starter', name: '曝光起步', price: 'NT$1,500', unit: '/ 月', emoji: '📣',
    features: ['每週 1 則贊助卡片', '地圖據點曝光', '優惠券領取與核銷', '每週成效摘要'],
  },
  {
    id: 'event', name: '活動合作', price: 'NT$5,000', unit: '/ 檔', emoji: '🎪',
    features: ['活動看板置頂 7 天', '現場簽到任務', '限定優惠碼', '活動現場人流回報'],
    highlight: true,
  },
  {
    id: 'flagship', name: '校園旗艦', price: 'NT$15,000', unit: '/ 月', emoji: '🚀',
    features: ['首頁品牌位＋每週貼文', '校園大使合作', '完整數據報表', '專屬活動頁與 QR'],
  },
];

export const CONTACT_EMAIL = 'partner@nutn-avatar.demo';

export function seedEvents() {
  const day = (n, h, m = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  return [
    {
      id: 'ev1', title: '夏夜序曲・社團成發', emoji: '🎸', host: '熱音社',
      place: '活動中心前廣場', startAt: day(2, 19), going: 128, capacity: 200, tag: '社團',
      description: '六個樂團接力演出，免費入場，現場還有手作市集。',
    },
    {
      id: 'ev2', title: '阿勃勒攝影散步', emoji: '📷', host: '攝影社',
      place: '圖書館前集合', startAt: day(4, 16, 30), going: 46, capacity: 60, tag: '攝影',
      description: '帶上手機或相機，一起把校園的黃金雨拍下來。',
    },
    {
      id: 'ev3', title: '期末歐趴夜讀', emoji: '📚', host: '學生會',
      place: '圖書館 3F', startAt: day(6, 20), going: 210, capacity: 300, tag: '讀書',
      description: '延長開放、免費咖啡與學長姐解題桌，一起撐過期末。',
    },
  ];
}

export function seedCheckins() {
  const t = (min) => new Date(Date.now() - min * 60000).toISOString();
  return {
    library: { counts: { quiet: 14, normal: 23, busy: 9 }, updatedAt: t(6) },
    track: { counts: { quiet: 3, normal: 11, busy: 21 }, updatedAt: t(4) },
    cafeteria: { counts: { quiet: 2, normal: 9, busy: 34 }, updatedAt: t(2) },
    activity: { counts: { quiet: 8, normal: 16, busy: 12 }, updatedAt: t(12) },
    red: { counts: { quiet: 18, normal: 12, busy: 4 }, updatedAt: t(15) },
    gate: { counts: { quiet: 6, normal: 21, busy: 8 }, updatedAt: t(1) },
  };
}

export function seedNotifications() {
  const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
  return [
    { id: 'nt1', emoji: '🔥', title: '你的留言正在發燒', body: '「今天在校門口看到超可愛的校狗」本週獲得 12 個讚。', createdAt: ago(18), read: false },
    { id: 'nt2', emoji: '🎪', title: '今晚活動中心有社團成發', body: '熱音社「夏夜序曲」19:00 免費入場，已 128 人報名。', createdAt: ago(95), read: false },
    { id: 'nt3', emoji: '🎯', title: '每日任務已更新', body: '今天發布 1 則留言可獲得 30 XP，連續活躍還有額外獎勵。', createdAt: ago(240), read: true },
  ];
}

export function seedReports() {
  return [];
}
