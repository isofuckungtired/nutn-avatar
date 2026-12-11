import { CONTACT_EMAIL, INTERESTS, PACKAGES, SPONSORS } from '../data.js';
import { copyText, esc, toast } from '../ui.js';

/* 示範數據：僅供產品提案展示，非真實後台數字 */
const DEMO_METRICS = {
  mau: '3,240',
  dailyOpens: '1,180',
  checkins: '8,640',
  coupons: '497',
  dwell: '4 分 32 秒',
  rsvp: '312',
};

const DEMO_WEEK = [
  { day: '一', value: 42 },
  { day: '二', value: 55 },
  { day: '三', value: 48 },
  { day: '四', value: 68 },
  { day: '五', value: 84 },
  { day: '六', value: 37 },
  { day: '日', value: 31 },
];

const DEMO_AUDIENCE = [
  { id: 'food', pct: 34 },
  { id: 'club', pct: 24 },
  { id: 'study', pct: 18 },
  { id: 'sport', pct: 12 },
  { id: 'lost', pct: 7 },
  { id: 'game', pct: 5 },
];

const DEMO_HOURS = [
  { label: '08–10', pct: 38 },
  { label: '10–12', pct: 64 },
  { label: '12–14', pct: 88 },
  { label: '14–16', pct: 57 },
  { label: '16–18', pct: 73 },
  { label: '18–22', pct: 92 },
];

const weekMax = Math.max(...DEMO_WEEK.map((d) => d.value));

export function renderPartners(root) {
  const interestOf = (id) => INTERESTS.find((i) => i.id === id) || { label: id, emoji: '✨' };

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">校園合作 · 企業方案</div>
        <h1 class="title">讓品牌走進南大日常</h1>
        <p class="subtitle">學生每天打開的校園分身，是最靠近校園生活的媒體版位。</p>
      </div>
      <button class="icon-btn" id="partners-back" type="button" aria-label="返回探索">✕</button>
    </header>

    <div class="demo-banner">
      <span class="demo-tag">示範頁面</span>
      <span>以下成效數據、商家與方案報價皆為產品展示用，非真實後台數字或合作合約。</span>
    </div>

    <div class="partner-hero">
      <div class="partner-hero-top">
        <span class="badge brand">🎯 校園場景行銷</span>
        <span class="badge">府城校區</span>
      </div>
      <h2>把優惠放在學生真正會經過的位置</h2>
      <p>南大分身結合地圖留言、即時簽到與每日任務，讓合作商家在對的時機、對的地點被看見，而不是淹沒在一般社群貼文中。</p>
      <div class="partner-hero-stats">
        <span><b>${DEMO_METRICS.mau}</b><i>月活躍學生（示範）</i></span>
        <span><b>${DEMO_METRICS.dailyOpens}</b><i>每日開啟（示範）</i></span>
        <span><b>${DEMO_METRICS.dwell}</b><i>平均停留（示範）</i></span>
      </div>
    </div>

    <div class="section-head"><h2>合作版位如何運作</h2><span class="hint">從曝光到到店</span></div>
    <div class="flow-steps">
      <div class="flow-step"><span>1</span><b>地圖曝光</b><i>商家據點出現在校園地圖與贊助卡片。</i></div>
      <div class="flow-step"><span>2</span><b>任務導流</b><i>簽到任務與每日任務引導學生走到店附近。</i></div>
      <div class="flow-step"><span>3</span><b>優惠核銷</b><i>出示 App 優惠碼，店家快速確認、累積成效。</i></div>
      <div class="flow-step"><span>4</span><b>數據回饋</b><i>每週提供曝光、領券與熱門時段摘要。</i></div>
    </div>

    <div class="section-head"><h2>示範成效後台</h2><span class="hint">Demo dashboard</span></div>
    <div class="stats four">
      <div class="stat-box"><b>${DEMO_METRICS.mau}</b><span>月活躍</span></div>
      <div class="stat-box"><b>${DEMO_METRICS.checkins}</b><span>月簽到</span></div>
      <div class="stat-box"><b>${DEMO_METRICS.coupons}</b><span>優惠領取</span></div>
      <div class="stat-box"><b>${DEMO_METRICS.rsvp}</b><span>活動報名</span></div>
    </div>

    <div class="card chart-card">
      <div class="row"><b class="grow">一週活躍趨勢</b><span class="small faint">單位：開啟次數（示範）</span></div>
      <div class="bar-chart">
        ${DEMO_WEEK.map((d) => `<div class="bar-col">
          <span class="bar-val">${d.value}</span>
          <span class="bar-track"><i style="height:${Math.round((d.value / weekMax) * 100)}%"></i></span>
          <span class="bar-label">${d.day}</span>
        </div>`).join('')}
      </div>
    </div>

    <div class="grid-2 mt-12">
      <div class="card chart-card">
        <b>學生興趣分布</b>
        <div class="donut-list">
          ${DEMO_AUDIENCE.map((row) => {
            const info = interestOf(row.id);
            return `<div class="donut-row">
              <span class="grow">${info.emoji} ${esc(info.label)}</span>
              <span class="mini-track"><i style="width:${row.pct * 2.4}%"></i></span>
              <b>${row.pct}%</b>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div class="card chart-card">
        <b>活躍時段</b>
        <div class="donut-list">
          ${DEMO_HOURS.map((row) => `<div class="donut-row">
            <span class="grow">${row.label}</span>
            <span class="mini-track"><i style="width:${row.pct}%"></i></span>
            <b>${row.pct}</b>
          </div>`).join('')}
        </div>
      </div>
    </div>
    <p class="small faint center mt-8">以上圖表為版面示意，實際後台會依 Firebase Analytics 與核銷紀錄產生。</p>

    <div class="section-head"><h2>合作方案</h2><span class="hint">皆為示範報價</span></div>
    <div class="package-list">
      ${PACKAGES.map((pkg) => `<div class="package-card ${pkg.highlight ? 'highlight' : ''}">
        ${pkg.highlight ? '<span class="package-flag">最受歡迎</span>' : ''}
        <div class="row">
          <span class="package-emoji">${pkg.emoji}</span>
          <div class="grow">
            <b>${esc(pkg.name)}</b>
            <span class="small faint">適合${pkg.id === 'starter' ? '在地商家' : pkg.id === 'event' ? '社團與活動主辦' : '品牌長期經營'}</span>
          </div>
        </div>
        <div class="package-price"><b>${esc(pkg.price)}</b><span>${esc(pkg.unit)}</span></div>
        <ul class="package-features">
          ${pkg.features.map((f) => `<li>${esc(f)}</li>`).join('')}
        </ul>
        <button class="btn ${pkg.highlight ? 'primary' : 'ghost'} block" type="button" data-inquire="${pkg.id}">洽詢這個方案</button>
      </div>`).join('')}
    </div>
    <p class="small faint center mt-8">示範報價與方案內容僅供展示，實際合作條件另行討論。</p>

    <div class="section-head"><h2>已合作商家</h2><span class="hint">示範資料</span></div>
    <div class="sponsor-list">
      ${SPONSORS.map((sp) => `<div class="sponsor-row" style="--sp:${sp.color}">
        <span class="sponsor-emoji">${sp.emoji}</span>
        <div class="grow">
          <b>${esc(sp.name)}</b>
          <span class="small faint">${esc(sp.offer)}</span>
        </div>
        <span class="sponsor-row-stats"><b>${sp.stats.views}</b><i>曝光</i><b>${sp.stats.coupons}</b><i>領券</i></span>
      </div>`).join('')}
    </div>

    <div class="section-head"><h2>為什麼選南大分身</h2><span class="hint">學生端永遠免費</span></div>
    <div class="card" style="padding:16px;display:grid;gap:12px">
      <div class="value-row"><span>📍</span><div><b>場景原生</b><p class="small muted">優惠與地點、簽到、任務綁定，學生在需要的那一刻看到。</p></div></div>
      <div class="value-row"><span>🎓</span><div><b>校內信任</b><p class="small muted">校內信箱驗證與內容審核，降低廣告干擾與假帳號。</p></div></div>
      <div class="value-row"><span>📊</span><div><b>可量化</b><p class="small muted">曝光、領券、核銷與活動報名都能回溯，預算花在哪裡看得見。</p></div></div>
      <div class="value-row"><span>🚀</span><div><b>可延伸</b><p class="small muted">同一套版位可延伸到活動、徵才、租屋與校園服務。</p></div></div>
    </div>

    <div class="section-head"><h2>合作洽詢</h2><span class="hint">示範聯絡信箱</span></div>
    <div class="card contact-card">
      <b>想在校園裡被看見？</b>
      <p class="small muted">留下你的品牌與想推廣的內容，我們會提供客製化的校園合作建議。此為示範頁面，信箱不會真的寄出。</p>
      <div class="contact-mail">${esc(CONTACT_EMAIL)}</div>
      <div class="row" style="gap:8px">
        <button class="btn ghost grow" id="copy-email" type="button">複製信箱</button>
        <a class="btn primary grow" href="mailto:${esc(CONTACT_EMAIL)}?subject=%E5%8D%97%E5%A4%A7%E5%88%86%E8%BA%AB%E5%90%88%E4%BD%9C%E6%B4%BD%E8%A9%A2">寄信洽詢</a>
      </div>
      <p class="small faint center" style="margin:10px 0 0">學生自主開發的畢業研究／實作專案，非正式上架產品。</p>
    </div>

    <div class="row mt-16" style="justify-content:center">
      <a class="btn small ghost" href="#/explore">← 回到校園探索</a>
    </div>
  </section>`;

  root.querySelector('#partners-back').onclick = () => { location.hash = '#/explore'; };

  root.querySelector('#copy-email').onclick = async () => {
    const ok = await copyText(CONTACT_EMAIL);
    toast(ok ? '已複製合作信箱' : `合作信箱：${CONTACT_EMAIL}`, ok ? 'ok' : 'info', 3200);
  };

  root.querySelectorAll('[data-inquire]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pkg = PACKAGES.find((p) => p.id === btn.dataset.inquire);
      const subject = encodeURIComponent(`南大分身合作洽詢：${pkg?.name || '方案'}`);
      const body = encodeURIComponent(`你好，我對「${pkg?.name || ''}」方案有興趣，想進一步了解。\n\n品牌／單位：\n聯絡人：\n想推廣的內容：`);
      location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
      toast('已開啟郵件軟體（示範）', 'info', 2600);
    });
  });
}
