/* v4 合作商家後台：成效、漏斗、ROI、優惠券、核銷與名單匯出。
 * 所有數字都分成「示範基線」與「本機即時」兩層，避免誤認為真實後台。
 */
import { MERCHANT_BASELINE, SPONSORS, leadStageOf } from '../data.js';
import { ROLES, roleCan, roleOf } from '../roles.js';
import {
  claimsForSponsor,
  createCoupon,
  currentDemoRole,
  getRoiSettings,
  leadFunnel,
  leads,
  merchantCouponList,
  merchantMetrics,
  redemptionsFor,
  redeemCoupon,
  saveRoiSettings,
  setDemoRole,
  toggleCoupon,
  updateLeadStage,
} from '../store.js';
import { downloadCSV, stamp } from '../csv.js';
import { askConfirm, esc, openSheet, refresh, timeAgo, toast } from '../ui.js';

const nf = new Intl.NumberFormat('zh-TW');
const MODEL = { exposuresPerDollar: 6, claimRate: 0.05 };

let sponsorId = 'sp1';
let tab = 'overview';

function currentSponsor() {
  return SPONSORS.find((sponsor) => sponsor.id === sponsorId) || SPONSORS[0];
}

function roleBarHTML() {
  const current = currentDemoRole();
  const role = roleOf(current);
  return `<div class="card role-switch">
    <div class="row">
      <b class="grow">示範身分 · 權限展示</b>
      <span class="badge brand">${role.emoji} ${esc(role.label)}</span>
    </div>
    <p class="small faint" style="margin:4px 0 10px">商家後台需要「合作商家」或「平台管理員」權限；正式版由伺服器驗證。</p>
    <div class="role-grid">
      ${ROLES.map((item) => `<button class="role-btn ${item.id === current ? 'on' : ''}" type="button" data-role="${item.id}" aria-pressed="${item.id === current}">
        <span>${item.emoji}</span><b>${esc(item.label)}</b><i>${esc(item.desc)}</i>
      </button>`).join('')}
    </div>
  </div>`;
}

function roiCalc({ budget, ticket, rate }) {
  const exposures = Math.round(budget * MODEL.exposuresPerDollar);
  const claims = Math.round(exposures * MODEL.claimRate);
  const visits = Math.round(claims * (rate / 100));
  const revenue = Math.round(visits * ticket);
  const roi = budget > 0 ? revenue / budget : 0;
  return { exposures, claims, visits, revenue, roi };
}

function tabButton(id, label, emoji) {
  return `<button class="dash-tab ${tab === id ? 'on' : ''}" type="button" data-mtab="${id}" aria-pressed="${tab === id}">${emoji} ${label}</button>`;
}

function overviewHTML(metrics) {
  const { baseline, live } = metrics;
  const settings = getRoiSettings(sponsorId);
  const totals = {
    views: baseline.views + live.views,
    claims: baseline.claims + live.claims,
    redemptions: baseline.redemptions + live.redemptions,
    revenue: baseline.revenue + live.revenue,
  };
  const model = roiCalc(settings);
  const tone = model.roi >= 3 ? 'ok' : model.roi >= 1 ? 'warn' : 'danger';
  return `<div class="kpi-grid">
      <div class="kpi"><span>曝光</span><b>${nf.format(totals.views)}</b><i>基線 ${nf.format(baseline.views)} · 本機 ${live.views}</i></div>
      <div class="kpi"><span>領券</span><b>${nf.format(totals.claims)}</b><i>基線 ${nf.format(baseline.claims)} · 本機 ${live.claims}</i></div>
      <div class="kpi"><span>核銷</span><b>${nf.format(totals.redemptions)}</b><i>基線 ${nf.format(baseline.redemptions)} · 本機 ${live.redemptions}</i></div>
      <div class="kpi"><span>營業額</span><b>NT$${nf.format(totals.revenue)}</b><i>基線 NT$${nf.format(baseline.revenue)} · 本機 NT$${nf.format(live.revenue)}</i></div>
    </div>

    <div class="card panel mt-12">
      <div class="row"><b class="grow">示範基線 vs 本機即時</b><span class="badge warn">示範資料</span></div>
      <div class="metric-table">
        <div class="metric-row head"><span>指標</span><span>示範基線</span><span>本機即時</span></div>
        <div class="metric-row"><span>優惠券曝光</span><b>${nf.format(baseline.views)}</b><b class="ok-text">${nf.format(live.views)}</b></div>
        <div class="metric-row"><span>領券數</span><b>${nf.format(baseline.claims)}</b><b class="ok-text">${nf.format(live.claims)}</b></div>
        <div class="metric-row"><span>核銷數</span><b>${nf.format(baseline.redemptions)}</b><b class="ok-text">${nf.format(live.redemptions)}</b></div>
        <div class="metric-row"><span>營業額</span><b>NT$${nf.format(baseline.revenue)}</b><b class="ok-text">NT$${nf.format(live.revenue)}</b></div>
        <div class="metric-row"><span>領券率</span><b>${baseline.views ? Math.round((baseline.claims / baseline.views) * 100) : 0}%</b><b class="ok-text">${live.views ? Math.round((live.claims / live.views) * 100) : 0}%</b></div>
      </div>
      <p class="small faint" style="margin:8px 0 0">左側是提案用基線；右側來自這台裝置的實際操作事件（開啟優惠券、領取、核銷）。</p>
    </div>

    <div class="section-head"><h2>轉換漏斗</h2><span class="hint">基線＋本機合計</span></div>
    <div class="card funnel-card">
      ${[
        { label: '看到優惠', value: totals.views, tone: 'brand' },
        { label: '領取優惠券', value: totals.claims, tone: 'cyan' },
        { label: '到店核銷', value: totals.redemptions, tone: 'ok' },
      ].map((step, index) => {
        const width = totals.views ? Math.max(4, Math.round((step.value / totals.views) * 100)) : 0;
        return `<div class="funnel-row">
          <span class="funnel-label">${step.label}</span>
          <span class="funnel-track"><i class="${step.tone}" style="width:${width}%"></i></span>
          <b>${nf.format(step.value)}</b>
          <span class="small faint">${index === 0 ? '100%' : `${Math.round((step.value / Math.max(1, totals.views)) * 100)}%`}</span>
        </div>`;
      }).join('')}
    </div>

    <div class="section-head"><h2>ROI 試算</h2><span class="hint">可調整並儲存</span></div>
    <div class="card roi-card">
      <label class="roi-field" for="m-roi-budget">
        <span>每月合作預算 <b id="m-roi-budget-label">NT$${nf.format(settings.budget)}</b></span>
        <input class="roi-range" id="m-roi-budget" type="range" min="1500" max="30000" step="500" value="${settings.budget}" />
      </label>
      <div class="roi-inputs">
        <label class="field"><span>平均客單價（元）</span><input class="input" id="m-roi-ticket" type="number" min="30" max="5000" step="10" value="${settings.ticket}" inputmode="numeric" /></label>
        <label class="field"><span>預估到店率（%）</span><input class="input" id="m-roi-rate" type="number" min="1" max="40" step="1" value="${settings.rate}" inputmode="numeric" /></label>
      </div>
      <div class="roi-stats" id="m-roi-results">
        <div class="stat-box"><b>${nf.format(model.exposures)}</b><span>預估曝光</span></div>
        <div class="stat-box"><b>${nf.format(model.claims)}</b><span>預估領券</span></div>
        <div class="stat-box"><b>${nf.format(model.visits)}</b><span>預估到店</span></div>
        <div class="stat-box"><b>NT$${nf.format(model.revenue)}</b><span>預估營收</span></div>
      </div>
      <div class="roi-highlight ${tone}" id="m-roi-highlight">
        <span>每投入 NT$1 預估帶回</span>
        <b id="m-roi-value">NT$${model.roi.toFixed(2)}</b>
        <span class="small ${tone === 'ok' ? 'ok-text' : tone === 'warn' ? 'warn-text' : 'danger-text'}" id="m-roi-hint">${model.roi >= 3 ? '高於一般校園行銷門檻' : model.roi >= 1 ? '接近損益平衡' : '建議調整客單價或到店率'}</span>
      </div>
      <button class="btn soft block mt-12" id="m-roi-save" type="button">儲存這組設定</button>
      <p class="small faint roi-note">示範模型：每 1 元預算約 6 次曝光、5% 領券率、再乘上到店率；非成效承諾。</p>
    </div>`;
}

function couponsHTML(metrics) {
  const list = merchantCouponList(sponsorId);
  return `<div class="row" style="gap:8px;margin-bottom:4px">
      <span class="badge brand">${list.length} 張優惠券</span>
      <span class="badge">${list.filter((coupon) => coupon.active).length} 張啟用中</span>
      <span class="grow"></span>
      <button class="btn small primary" id="m-coupon-create" type="button">＋ 建立</button>
    </div>
    <div class="coupon-manage">
      ${list.length ? list.map((coupon) => `<div class="coupon-manage-card ${coupon.active ? '' : 'off'}">
        <div class="row">
          <span class="coupon-emoji">${coupon.emoji || '🎟️'}</span>
          <div class="grow">
            <b>${esc(coupon.title)}</b>
            <span class="small faint">${esc(coupon.description || coupon.reward)}</span>
          </div>
          <span class="badge ${coupon.active ? 'ok' : 'danger'}">${coupon.active ? '啟用' : '停用'}</span>
        </div>
        <div class="coupon-metrics">
          <span><b>${coupon.stats.claims}</b> 已領</span>
          <span><b>${coupon.stats.redeemed}</b> 已核銷</span>
          <span><b>${coupon.stats.remaining == null ? '∞' : coupon.stats.remaining}</b> 剩餘</span>
          <span class="coupon-code grow">${esc(coupon.code)}</span>
        </div>
        <div class="row">
          <button class="btn small ${coupon.active ? 'danger' : 'primary'}" data-toggle-coupon="${esc(coupon.id)}" type="button">${coupon.active ? '停用' : '重新啟用'}</button>
          <span class="small faint grow">建立於 ${timeAgo(coupon.createdAt)}</span>
        </div>
      </div>`).join('') : '<div class="empty"><strong>還沒有優惠券</strong>建立第一張校園優惠，學生就能在首頁領取。</div>'}
    </div>
    <p class="small faint mt-12">停用後學生仍看得到已領取的券，但不能再領取；核銷紀錄會保留。</p>`;
}

function redeemHTML(metrics) {
  const redemptions = redemptionsFor(sponsorId).slice(0, 8);
  const claims = metrics.claims.slice(0, 8);
  return `<div class="card panel">
      <div class="row"><b class="grow">核銷驗證</b><span class="badge warn">商家操作</span></div>
      <p class="small faint" style="margin:4px 0 10px">輸入學生出示的專屬核銷碼；成功後會寫入本機紀錄與營收。</p>
      <form id="m-redeem-form" class="redeem-form">
        <label class="field grow"><span>核銷碼</span><input class="input" id="m-redeem-code" placeholder="NUTN-ABL-50-XXXX" autocomplete="off" required /></label>
        <label class="field" style="max-width:120px"><span>金額</span><input class="input" id="m-redeem-amount" type="number" min="0" step="10" value="180" inputmode="numeric" /></label>
        <button class="btn primary" type="submit">核銷</button>
      </form>
      <p class="small faint" style="margin:8px 0 0">示範提示：先到首頁領取優惠券，再回來輸入「我的優惠券」中的核銷碼。</p>
    </div>

    <div class="section-head"><h2>最近核銷</h2><span class="hint">${redemptions.length} 筆</span></div>
    <div class="admin-list">
      ${redemptions.length ? redemptions.map((item) => `<div class="redeem-row">
        <div class="grow">
          <b>${esc(item.couponTitle)}</b>
          <span class="small faint">${esc(item.userName || '學生')} · ${timeAgo(item.at)}</span>
        </div>
        <span class="coupon-code">${esc(item.code)}</span>
        <b class="ok-text">NT$${nf.format(item.amount)}</b>
      </div>`).join('') : '<div class="empty"><strong>還沒有核銷</strong>核銷後會出現在這裡，並計入本機營收。</div>'}
    </div>

    <div class="section-head"><h2>已領取待核銷</h2><span class="hint">${claims.filter((claim) => claim.status === 'claimed').length} 張</span></div>
    <div class="admin-list">
      ${claims.length ? claims.map((claim) => `<div class="redeem-row">
        <div class="grow">
          <b>${esc(claim.couponTitle)}</b>
          <span class="small faint">${esc(claim.userName || '學生')} · ${timeAgo(claim.claimedAt)}</span>
        </div>
        <span class="coupon-code">${esc(claim.code)}</span>
        <span class="badge ${claim.status === 'redeemed' ? 'ok' : 'warn'}">${claim.status === 'redeemed' ? '已核銷' : '待核銷'}</span>
      </div>`).join('') : '<div class="empty"><strong>沒有領取紀錄</strong>學生領券後會集中在這裡。</div>'}
    </div>`;
}

function leadsHTML() {
  const list = leads();
  const funnel = leadFunnel();
  return `<div class="lead-funnel">
      ${funnel.map((stage) => `<div class="funnel-step"><span class="funnel-emoji">${stage.emoji}</span><b>${stage.count}</b><span>${esc(stage.label)}</span></div>`).join('')}
    </div>
    <div class="row mt-12" style="gap:8px;flex-wrap:wrap">
      <button class="btn small ghost" id="m-export-leads" type="button">匯出合作名單 CSV</button>
      <button class="btn small ghost" id="m-export-claims" type="button">匯出領券 CSV</button>
      <button class="btn small ghost" id="m-export-redeem" type="button">匯出核銷 CSV</button>
    </div>
    <div class="admin-list mt-12">
      ${list.length ? list.map((lead) => `<div class="lead-row">
        <div class="row"><b class="grow">${esc(lead.brand)}</b><span class="badge brand">${leadStageOf(lead.stage).emoji} ${esc(leadStageOf(lead.stage).label)}</span></div>
        <span class="small muted">${esc(lead.contact)}</span>
        ${lead.goal ? `<span class="small faint">${esc(lead.goal)}</span>` : ''}
        <select class="input small-input" data-lead="${esc(lead.id)}" aria-label="更新 ${esc(lead.brand)} 階段">
          ${['new', 'contacted', 'proposal', 'won', 'lost'].map((id) => `<option value="${id}" ${id === (lead.stage || 'new') ? 'selected' : ''}>${leadStageOf(id).emoji} ${leadStageOf(id).label}</option>`).join('')}
        </select>
      </div>`).join('') : '<div class="empty"><strong>還沒有合作名單</strong>從「合作方案」頁送出的洽詢會出現在這裡。</div>'}
    </div>
    <p class="small faint mt-12">名單為平台層級資料；示範版存在這台裝置，正式版需由 CRM 與權限控管。</p>`;
}

export function renderMerchant(root) {
  const role = currentDemoRole();
  const canUse = roleCan(role, 'commerce');
  if (!SPONSORS.some((sponsor) => sponsor.id === sponsorId)) sponsorId = SPONSORS[0].id;
  const sponsor = currentSponsor();
  const metrics = merchantMetrics(sponsorId);

  if (!canUse) {
    root.innerHTML = `<section class="view">
      <header class="appbar">
        <div>
          <div class="eyebrow">合作商家 · 示範後台</div>
          <h1 class="title">需要商家權限</h1>
          <p class="subtitle">目前是「${esc(roleOf(role).label)}」身分，只能瀏覽。切換為合作商家或平台管理員即可查看成效與核銷。</p>
        </div>
        <button class="icon-btn" id="merchant-back" type="button" aria-label="返回個人頁">✕</button>
      </header>
      ${roleBarHTML()}
      <div class="card gate-card mt-12">
        <span class="gate-emoji">🏪</span>
        <b>商家後台包含營業數據</b>
        <p class="small muted">正式版只會顯示與登入商家綁定的門市與優惠券，不會看到其他商家資料。</p>
      </div>
      <div class="row mt-16" style="justify-content:center"><a class="btn small ghost" href="#/profile">← 回到個人頁</a></div>
    </section>`;
    root.querySelector('#merchant-back').onclick = () => { location.hash = '#/profile'; };
    root.querySelectorAll('[data-role]').forEach((btn) => {
      btn.onclick = () => {
        setDemoRole(btn.dataset.role);
        toast(`已切換為${roleOf(btn.dataset.role).label}`, 'ok');
        refresh();
      };
    });
    return;
  }

  let body = '';
  if (tab === 'coupons') body = couponsHTML(metrics);
  else if (tab === 'redeem') body = redeemHTML(metrics);
  else if (tab === 'leads') body = leadsHTML();
  else body = overviewHTML(metrics);

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">合作商家 · 示範後台</div>
        <h1 class="title">${esc(sponsor.emoji)} ${esc(sponsor.name)}</h1>
        <p class="subtitle">${esc(sponsor.tagline)}</p>
      </div>
      <button class="icon-btn" id="merchant-back" type="button" aria-label="返回個人頁">✕</button>
    </header>

    ${roleBarHTML()}

    <div class="demo-banner mt-12">
      <span class="demo-tag">示範</span>
      <span>示範基線、方案與營收為產品展示；「本機即時」才是這台裝置的操作累積。</span>
    </div>

    <div class="sponsor-picker mt-12" role="group" aria-label="選擇示範商家">
      ${SPONSORS.map((item) => `<button class="sponsor-pick ${item.id === sponsorId ? 'on' : ''}" type="button" data-sponsor="${item.id}" aria-pressed="${item.id === sponsorId}" style="--sp:${item.color}">
        <span>${item.emoji}</span><b>${esc(item.name)}</b>
      </button>`).join('')}
    </div>

    <div class="dash-tabs" role="tablist" aria-label="商家後台分頁">
      ${tabButton('overview', '總覽', '📊')}
      ${tabButton('coupons', '優惠券', '🎟️')}
      ${tabButton('redeem', '核銷', '✅')}
      ${tabButton('leads', '名單', '🤝')}
    </div>

    <div class="dash-body">
      ${body}
    </div>

    <div class="row mt-16" style="justify-content:center">
      <a class="btn small ghost" href="#/profile">← 回到個人頁</a>
      <a class="btn small ghost" href="#/explore">看學生端首頁</a>
    </div>
  </section>`;

  root.querySelector('#merchant-back').onclick = () => { location.hash = '#/profile'; };

  root.querySelectorAll('[data-role]').forEach((btn) => {
    btn.onclick = () => {
      setDemoRole(btn.dataset.role);
      toast(`已切換為${roleOf(btn.dataset.role).label}`, 'ok');
      refresh();
    };
  });

  root.querySelectorAll('[data-sponsor]').forEach((btn) => {
    if (btn.classList.contains('sponsor-card')) return;
    btn.onclick = () => {
      sponsorId = btn.dataset.sponsor;
      refresh();
    };
  });

  root.querySelectorAll('[data-mtab]').forEach((btn) => {
    btn.onclick = () => {
      tab = btn.dataset.mtab;
      refresh();
    };
  });

  if (tab === 'overview') {
    const budgetEl = root.querySelector('#m-roi-budget');
    const budgetLabel = root.querySelector('#m-roi-budget-label');
    const ticketEl = root.querySelector('#m-roi-ticket');
    const rateEl = root.querySelector('#m-roi-rate');
    const results = root.querySelector('#m-roi-results');
    const highlight = root.querySelector('#m-roi-highlight');
    const valueEl = root.querySelector('#m-roi-value');
    const hintEl = root.querySelector('#m-roi-hint');
    const clamp = (value, min, max, fallback) => {
      const num = Number(value);
      return Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback;
    };
    const paint = () => {
      const budget = clamp(budgetEl.value, 1500, 30000, 5000);
      const ticket = clamp(ticketEl.value, 30, 5000, 180);
      const rate = clamp(rateEl.value, 1, 40, 6);
      budgetLabel.textContent = `NT$${nf.format(budget)}`;
      const model = roiCalc({ budget, ticket, rate });
      const tone = model.roi >= 3 ? 'ok' : model.roi >= 1 ? 'warn' : 'danger';
      results.innerHTML = `
        <div class="stat-box"><b>${nf.format(model.exposures)}</b><span>預估曝光</span></div>
        <div class="stat-box"><b>${nf.format(model.claims)}</b><span>預估領券</span></div>
        <div class="stat-box"><b>${nf.format(model.visits)}</b><span>預估到店</span></div>
        <div class="stat-box"><b>NT$${nf.format(model.revenue)}</b><span>預估營收</span></div>`;
      highlight.className = `roi-highlight ${tone}`;
      valueEl.textContent = `NT$${model.roi.toFixed(2)}`;
      hintEl.className = `small ${tone === 'ok' ? 'ok-text' : tone === 'warn' ? 'warn-text' : 'danger-text'}`;
      hintEl.textContent = model.roi >= 3 ? '高於一般校園行銷門檻' : model.roi >= 1 ? '接近損益平衡' : '建議調整客單價或到店率';
    };
    [budgetEl, ticketEl, rateEl].forEach((el) => el.addEventListener('input', paint));
    root.querySelector('#m-roi-save').onclick = () => {
      const saved = saveRoiSettings(sponsorId, {
        budget: budgetEl.value,
        ticket: ticketEl.value,
        rate: rateEl.value,
      });
      if (!saved) { toast('儲存失敗', 'warn'); return; }
      toast('已儲存 ROI 設定', 'ok');
      refresh();
    };
  }

  if (tab === 'coupons') {
    root.querySelectorAll('[data-toggle-coupon]').forEach((btn) => {
      btn.onclick = async () => {
        const card = btn.closest('.coupon-manage-card');
        const title = card?.querySelector('b')?.textContent?.trim() || '這張優惠券';
        const turningOff = btn.textContent.trim() === '停用';
        if (turningOff) {
          const yes = await askConfirm(`停用「${title}」後，學生將無法再領取，但已領取的券仍可核銷。`, {
            title: '停用優惠券',
            okText: '停用',
            danger: true,
          });
          if (!yes) return;
        }
        const result = toggleCoupon(btn.dataset.toggleCoupon);
        if (!result.ok) { toast(result.reason, 'warn'); return; }
        toast(result.coupon.active ? '已重新啟用優惠券' : '已停用優惠券', result.coupon.active ? 'ok' : 'info');
        refresh();
      };
    });

    root.querySelector('#m-coupon-create').onclick = () => {
      openSheet({
        title: '建立校園優惠券',
        content: `<div class="lead-form">
          <label class="field"><span>優惠名稱</span><input class="input" id="c-title" maxlength="40" placeholder="例：晚餐折 20 元" /></label>
          <label class="field"><span>優惠內容</span><input class="input" id="c-reward" maxlength="40" placeholder="例：折 20 元" /></label>
          <label class="field"><span>說明</span><textarea class="textarea" id="c-desc" maxlength="160" rows="2" placeholder="使用時段、限制條件…"></textarea></label>
          <div class="row" style="gap:8px">
            <label class="field grow"><span>核銷代碼</span><input class="input" id="c-code" maxlength="32" placeholder="NUTN-DINNER-20" autocapitalize="characters" /></label>
            <label class="field" style="max-width:110px"><span>限量</span><input class="input" id="c-quota" type="number" min="1" max="9999" value="100" inputmode="numeric" /></label>
          </div>
          <div class="row" style="gap:8px">
            <label class="field grow"><span>圖示</span><input class="input" id="c-emoji" maxlength="4" value="🎟️" /></label>
            <button class="btn primary" id="c-submit" type="button">建立優惠券</button>
          </div>
          <p class="small faint">建立後會立即出現在學生首頁；所有資料與核銷都只存在這台裝置（示範）。</p>
        </div>`,
        onMount(body, close) {
          body.querySelector('#c-submit').onclick = () => {
            const result = createCoupon({
              sponsorId,
              title: body.querySelector('#c-title').value,
              reward: body.querySelector('#c-reward').value,
              description: body.querySelector('#c-desc').value,
              code: body.querySelector('#c-code').value,
              quota: body.querySelector('#c-quota').value,
              emoji: body.querySelector('#c-emoji').value || '🎟️',
            });
            if (!result.ok) { toast(result.reason, 'warn', 3600); return; }
            toast('已建立優惠券，學生首頁立即看得到', 'ok');
            close();
            refresh();
          };
        },
      });
    };
  }

  if (tab === 'redeem') {
    root.querySelector('#m-redeem-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const code = root.querySelector('#m-redeem-code').value;
      const amount = root.querySelector('#m-redeem-amount').value;
      const result = redeemCoupon(code, { amount, sponsorId });
      if (!result.ok) {
        toast(result.reason, result.permission ? 'warn' : 'error', 3600);
        return;
      }
      toast(`核銷成功：${result.redemption.couponTitle} · NT$${nf.format(result.redemption.amount)}`, 'ok', 3200);
      refresh();
    });
  }

  if (tab === 'leads') {
    root.querySelectorAll('[data-lead]').forEach((select) => {
      select.onchange = () => {
        updateLeadStage(select.dataset.lead, select.value);
        toast(`名單階段已更新為「${leadStageOf(select.value).label}」`, 'ok');
        refresh();
      };
    });

    const exportLeads = root.querySelector('#m-export-leads');
    if (exportLeads) {
      exportLeads.onclick = () => {
        const list = leads();
        if (!list.length) { toast('目前沒有名單可匯出', 'warn'); return; }
        downloadCSV(`nutn-leads-${stamp()}.csv`, list.map((lead) => ({
          brand: lead.brand,
          contact: lead.contact,
          goal: lead.goal,
          package: lead.packageId,
          stage: leadStageOf(lead.stage).label,
          createdAt: lead.createdAt,
          updatedAt: lead.updatedAt,
        })), [
          { key: 'brand', label: '品牌' },
          { key: 'contact', label: '聯絡方式' },
          { key: 'goal', label: '需求' },
          { key: 'package', label: '方案' },
          { key: 'stage', label: '階段' },
          { key: 'createdAt', label: '建立時間' },
          { key: 'updatedAt', label: '更新時間' },
        ]);
        toast('已匯出合作名單 CSV', 'ok');
      };
    }

    const exportClaims = root.querySelector('#m-export-claims');
    if (exportClaims) {
      exportClaims.onclick = () => {
        const list = claimsForSponsor(sponsorId);
        if (!list.length) { toast('目前沒有領券紀錄', 'warn'); return; }
        downloadCSV(`nutn-claims-${stamp()}.csv`, list, [
          { key: 'code', label: '核銷碼' },
          { key: 'couponTitle', label: '優惠券' },
          { key: 'userName', label: '學生' },
          { key: 'status', label: '狀態' },
          { key: 'claimedAt', label: '領取時間' },
          { key: 'redeemedAt', label: '核銷時間' },
        ]);
        toast('已匯出領券 CSV', 'ok');
      };
    }

    const exportRedeem = root.querySelector('#m-export-redeem');
    if (exportRedeem) {
      exportRedeem.onclick = () => {
        const list = redemptionsFor(sponsorId);
        if (!list.length) { toast('目前沒有核銷紀錄', 'warn'); return; }
        downloadCSV(`nutn-redemptions-${stamp()}.csv`, list, [
          { key: 'code', label: '核銷碼' },
          { key: 'couponTitle', label: '優惠券' },
          { key: 'userName', label: '學生' },
          { key: 'amount', label: '金額' },
          { key: 'at', label: '核銷時間' },
        ]);
        toast('已匯出核銷 CSV', 'ok');
      };
    }
  }
}
