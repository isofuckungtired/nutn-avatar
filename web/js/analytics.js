/* 本機事件追蹤：只用來呈現「可驗證的本機數據」，不會送到任何伺服器。
 * 正式版本可把 trackEvent 換成 Firebase Analytics 或自有 API。
 */
import { trackEvent } from './store.js';

let started = false;

export function initAnalytics() {
  if (started) return;
  started = true;

  trackEvent('app_open', { mode: 'web' });
  trackEvent('route_view', { route: currentRoute() });

  window.addEventListener('hashchange', () => {
    trackEvent('route_view', { route: currentRoute() });
  });
}

export function currentRoute() {
  const raw = (location.hash || '#/explore').replace(/^#/, '');
  const [path] = raw.split('?');
  return path.split('/').filter(Boolean)[0] || 'explore';
}

export const ANALYTICS_EVENT_LABELS = {
  app_open: '開啟 App',
  route_view: '頁面瀏覽',
  note_create: '發布留言',
  note_review: '留言待審',
  note_blocked: '留言被阻擋',
  note_approve: '留言通過',
  note_reject: '留言退回',
  note_quarantine: '留言隔離',
  note_remove: '留言刪除',
  reply_create: '送出回覆',
  report_create: '送出檢舉',
  report_escalate: '檢舉升級',
  poll_vote: '校園投票',
  checkin: '校園簽到',
  rsvp: '活動報名',
  coupon_view: '優惠券瀏覽',
  coupon_claim: '優惠券領取',
  coupon_redeem: '優惠券核銷',
  coupon_create: '建立優惠券',
  coupon_disable: '停用優惠券',
  coupon_enable: '啟用優惠券',
  lead_create: '合作洽詢',
  lead_stage: '名單階段更新',
  auth_signup: '雲端註冊',
  auth_signin: '雲端登入',
  auth_signout: '雲端登出',
  cloud_push: '上傳雲端',
  cloud_pull: '下載雲端',
  role_switch: '切換示範身分',
  appeal_create: '提出申訴',
  appeal_resolve: '處理申訴',
  sanction_create: '停權',
  sanction_lift: '解除停權',
};

export function eventLabel(name) {
  return ANALYTICS_EVENT_LABELS[name] || name;
}
