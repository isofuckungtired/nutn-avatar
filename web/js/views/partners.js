import { CONTACT_EMAIL, INTERESTS, PACKAGES, SPONSORS } from '../data.js';
import { addLead } from '../store.js';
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

/* 示範效益模型：數字僅供互動展示，非成效承諾。 */
const MODEL = { exposuresPerDollar: 6, claimRate: 0.05 };

const nf = new Intl.NumberFormat('zh-TW');

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function roiBodyHTML({ budget, ticket, rate }) {
  const exposures = Math.round(budget * MODEL.exposuresPerDollar);
  const claims = Math.round(exposures * MODEL.claimRate);
  const visits = Math.round(claims * (rate / 100));
  const revenue = Math.round(visits * ticket);
  const roi = budget > 0 ? revenue / budget : 0;
  const tone = roi >= 3 ? 'ok' : roi >= 1 ? 'warn' : 'danger';
  return `<div class="roi-stats">
      <div class="stat-box"><b>${nf.format(exposures)}</b><span>預估曝光</span></div>
      <div class="stat-box"><b>${nf.format(claims)}</b><span>預估領券</span></div>
      <div class="stat-box"><b>${nf.format(visits)}</b><span>預估到店</span></div>
      <div class="stat-box"><b>NT$${nf.format(revenue)}</b><span>預估營收</span></div>
    </div>
    <div class="roi-highlight ${tone}">
      <span>每投入 NT$1 預估帶回</span>
      <b>NT$${roi.toFixed(2)}</b>
      <span class="small ${tone === 'ok' ? 'ok-text' : tone === 'warn' ? 'warn-text' : 'danger-text'}">${roi >= 3 ? '高於一般校園行銷門檻' : roi >= 1 ? '接近損益平衡' : '建議調整客單價或到店率'}</span>
    </div>`;
}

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

    <div class="section-head"><h2>合作效益試算</h2><span class="hint">互動示範模型</span></div>
    <div class="card roi-card">
      <label class="roi-field" for="roi-budget">
        <span>每月預算 <b id="roi-budget-label">NT$5,000</b></span>
        <input class="roi-range" id="roi-budget" type="range" min="1500" max="30000" step="500" value="5000" />
      </label>
      <div class="roi-inputs">
        <label class="field"><span>平均客單價（元）</span><input class="input" id="roi-ticket" type="number" min="30" max="5000" step="10" value="180" inputmode="numeric" /></label>
        <label class="field"><span>預估到店率（%）</span><input class="input" id="roi-rate" type="number" min="1" max="40" step="1" value="6" inputmode="numeric" /></label>
      </div>
      <div class="roi-results" id="roi-results"></div>
      <p class="small faint roi-note">示範模型：以每 1 元預算約 6 次曝光、5% 領券率推估，非實際成效承諾。</p>
    </div>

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

    <div class="section-head"><h2>合作洽詢</h2><span class="hint">示範表單</span></div>
    <div class="card lead-card">
      <b>想在校園裡被看見？</b>
      <p class="small muted">留下品牌與想推廣的內容，我們會提供客製化的校園合作建議。此為示範表單，資料只會存在這台裝置的 localStorage，不會真的寄出。</p>
      <form id="lead-form" class="lead-form" novalidate>
        <label class="field"><span>品牌／單位 *</span>
          <input class="input" id="lead-brand" name="brand" maxlength="40" autocomplete="organization" placeholder="例：府城手搖飲" required />
        </label>
        <label class="field"><span>聯絡方式 *</span>
          <input class="input" id="lead-contact" name="contact" maxlength="80" autocomplete="email" placeholder="Email 或手機" required />
        </label>
        <label class="field"><span>想洽詢的方案</span>
          <select class="input" id="lead-package" name="packageId">
            <option value="">不指定，請建議</option>
            ${PACKAGES.map((pkg) => `<option value="${esc(pkg.id)}">${esc(pkg.name)} · ${esc(pkg.price)}</option>`).join('')}
          </select>
        </label>
        <label class="field"><span>想推廣的內容</span>
          <textarea class="input" id="lead-goal" name="goal" rows="3" maxlength="200" placeholder="例：平日中午學生優惠、開學季活動…"></textarea>
        </label>
        <button class="btn primary block" type="submit">送出示範洽詢</button>
        <p class="small faint center" style="margin:2px 0 0">送出後可在「內容治理後台」的合作名單看到這筆示範資料。</p>
      </form>
      <div class="contact-mail mt-12">${esc(CONTACT_EMAIL)}</div>
      <div class="row" style="gap:8px">
        <button class="btn ghost grow" id="copy-email" type="button">複製信箱</button>
        <a class="btn ghost grow" href="mailto:${esc(CONTACT_EMAIL)}?subject=%E5%8D%97%E5%A4%A7%E5%88%86%E8%BA%AB%E5%90%88%E4%BD%9C%E6%B4%BD%E8%A9%A2">寄信洽詢</a>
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

  /* 互動 ROI 試算 */
  const budgetEl = root.querySelector('#roi-budget');
  const budgetLabel = root.querySelector('#roi-budget-label');
  const ticketEl = root.querySelector('#roi-ticket');
  const rateEl = root.querySelector('#roi-rate');
  const roiResults = root.querySelector('#roi-results');

  const paintRoi = () => {
    const budget = clampNumber(budgetEl.value, 1500, 30000, 5000);
    const ticket = clampNumber(ticketEl.value, 30, 5000, 180);
    const rate = clampNumber(rateEl.value, 1, 40, 6);
    budgetLabel.textContent = `NT$${nf.format(budget)}`;
    roiResults.innerHTML = roiBodyHTML({ budget, ticket, rate });
  };
  budgetEl.addEventListener('input', paintRoi);
  ticketEl.addEventListener('input', paintRoi);
  rateEl.addEventListener('input', paintRoi);
  paintRoi();

  /* 合作洽詢：先在表單帶入方案，再捲到表單。 */
  const leadForm = root.querySelector('#lead-form');
  const packageSelect = root.querySelector('#lead-package');
  root.querySelectorAll('[data-inquire]').forEach((btn) => {
    btn.addEventListener('click', () => {
      packageSelect.value = btn.dataset.inquire;
      leadForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const brand = root.querySelector('#lead-brand');
      setTimeout(() => brand?.focus({ preventScroll: true }), 260);
      toast('已帶入方案，填寫資料即可送出示範洽詢', 'info', 2800);
    });
  });

  leadForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const brandInput = root.querySelector('#lead-brand');
    const contactInput = root.querySelector('#lead-contact');
    const goalInput = root.querySelector('#lead-goal');
    const brand = brandInput.value.trim();
    const contact = contactInput.value.trim();
    if (!brand) { brandInput.focus(); toast('請填寫品牌或單位名稱', 'warn'); return; }
    if (!contact) { contactInput.focus(); toast('請留下 Email 或手機', 'warn'); return; }
    addLead({
      brand,
      contact,
      goal: goalInput.value.trim(),
      packageId: packageSelect.value,
    });
    leadForm.reset();
    toast('已送出示範洽詢，可在治理後台查看', 'ok', 3200);
  });
}
