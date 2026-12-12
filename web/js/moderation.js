/* 內容安全啟發式規則：正式版應由伺服器端（Cloud Functions／API）執行同一套規則。
 * 這裡提供前端即時提示與示範資料，並非完整的内容審核。
 */
export const MODERATION_RULES = [
  {
    id: 'pii-id', label: '疑似身分證號', severity: 3, detail: '涉及敏感個資，禁止公開',
    test: (t) => /\b[A-Z][12]\d{8}\b/.test(t),
  },
  {
    id: 'harass', label: '疑似人身攻擊', severity: 3, detail: '違反友善校園規範',
    test: (t) => /(白痴|智障|廢物|去死|醜八怪|滾出|閉嘴)/.test(t),
  },
  {
    id: 'illegal', label: '疑似違法或高風險交易', severity: 3, detail: '涉及毒品、詐騙、代寫或私密影像等風險',
    test: (t) => /(毒品|裸照|代寫作業|借錢|詐騙|博弈|賭博|槍枝)/.test(t),
  },
  {
    id: 'pii-phone', label: '疑似手機號碼', severity: 2, detail: '避免公開個人聯絡資訊',
    test: (t) => /09\d{2}[- ]?\d{3}[- ]?\d{3}/.test(t),
  },
  {
    id: 'pii-email', label: '疑似電子郵件', severity: 2, detail: '避免公開個人聯絡資訊',
    test: (t) => /[\w.+-]+@[\w-]+\.[\w.-]+/.test(t),
  },
  {
    id: 'link', label: '外部連結', severity: 2, detail: '校外連結需人工確認',
    test: (t) => /(https?:\/\/|www\.|t\.me\/|line\.me\/)/i.test(t),
  },
  {
    id: 'ad', label: '疑似廣告推銷', severity: 2, detail: '避免業配、導購與私訊攬客',
    test: (t) => /(加\s*line|私訊|代購|投資|穩賺|免費領|抽獎|業配|折扣碼|下單)/i.test(t),
  },
  {
    id: 'profanity', label: '不雅字詞', severity: 1, detail: '可能影響閱讀體驗',
    test: (t) => /(幹你|靠北|機掰|shit|fuck)/i.test(t),
  },
  {
    id: 'flood', label: '大量重複字元', severity: 1, detail: '疑似洗版',
    test: (t) => /(.)\1{9,}/.test(t),
  },
];

/** 掃描文字，回傳 allow / review / block 與命中的規則。 */
export function scanText(text) {
  const value = String(text || '');
  const flags = MODERATION_RULES
    .filter((rule) => rule.test(value))
    .map(({ id, label, severity, detail }) => ({ id, label, severity, detail }));
  const maxSeverity = flags.reduce((max, flag) => Math.max(max, flag.severity), 0);
  const decision = maxSeverity >= 3 ? 'block' : flags.length ? 'review' : 'allow';
  return {
    decision,
    flags,
    maxSeverity,
    summary: flags.map((flag) => flag.label).join('、'),
  };
}

export const RATE_LIMITS = {
  note: { label: '留言', max: 5, windowMinutes: 60 },
  reply: { label: '回覆', max: 20, windowMinutes: 60 },
  report: { label: '檢舉', max: 10, windowMinutes: 60 },
};

export function rateLimitStatus(timestamps, kind, now = Date.now()) {
  const rule = RATE_LIMITS[kind];
  if (!rule) return { ok: true, remaining: Infinity, used: 0, max: Infinity };
  const windowMs = rule.windowMinutes * 60 * 1000;
  const recent = (Array.isArray(timestamps) ? timestamps : [])
    .filter((time) => now - new Date(time).getTime() < windowMs);
  return {
    ok: recent.length < rule.max,
    remaining: Math.max(0, rule.max - recent.length),
    used: recent.length,
    max: rule.max,
    windowMinutes: rule.windowMinutes,
    recent,
    retryAt: recent.length >= rule.max ? new Date(new Date(recent[0]).getTime() + windowMs) : null,
  };
}

export function flagLabel(flag) {
  return `${flag.label}（${flag.detail}）`;
}
