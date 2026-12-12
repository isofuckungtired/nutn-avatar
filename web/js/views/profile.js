import { INTERESTS, SPONSORS } from '../data.js';
import { noteCardHTML } from '../note-card.js';
import {
  adminStats,
  badgesForUser,
  cloudStatus,
  currentDemoRole,
  exportData,
  getState,
  levelInfo,
  logout,
  myCouponClaims,
  pullCloud,
  pushCloud,
  resetDemo,
  savedNotes,
  setDemoRole,
  signInCloud,
  signOutCloud,
  signUpCloud,
  statsForUser,
  streakCount,
  updateUser,
} from '../store.js';
import { ROLES, roleOf } from '../roles.js';
import { dismissInstall, installState, onInstallChange, openInstallHelp, promptInstall } from '../pwa.js';
import { askConfirm, avatarHTML, copyText, esc, fmtDate, openSheet, refresh, timeAgo, toast } from '../ui.js';

function couponClaimHTML(claim) {
  const sponsor = SPONSORS.find((sp) => sp.id === claim.sponsorId);
  const redeemed = claim.status === 'redeemed';
  return `<div class="my-coupon ${redeemed ? 'used' : ''}">
    <span class="coupon-emoji">${claim.coupon?.emoji || sponsor?.emoji || '🎟️'}</span>
    <div class="grow">
      <b>${esc(claim.couponTitle)}</b>
      <span class="small faint">${esc(sponsor?.name || '校園商家')} · ${redeemed ? '已核銷' : `領取於 ${timeAgo(claim.claimedAt)}`}</span>
      <code class="coupon-code">${esc(claim.code)}</code>
    </div>
    ${redeemed
      ? '<span class="badge">已使用</span>'
      : `<button class="btn small ghost" type="button" data-copy-code="${esc(claim.code)}">複製碼</button>`}
  </div>`;
}

function roleSwitchHTML(currentId = currentDemoRole()) {
  const currentRole = roleOf(currentId);
  return `<div class="card role-switch">
    <div class="row">
      <b class="grow">示範身分</b>
      <span class="badge brand">${currentRole.emoji} ${esc(currentRole.label)}</span>
    </div>
    <p class="small faint" style="margin:4px 0 10px">一鍵切換角色，體驗學生、內容管理員、合作商家與平台管理員看到的畫面與權限。正式版由登入帳號決定。</p>
    <div class="role-grid">
      ${ROLES.map((item) => `<button class="role-btn ${item.id === currentId ? 'on' : ''}" type="button" data-role="${item.id}" aria-pressed="${item.id === currentId}">
        <span>${item.emoji}</span><b>${esc(item.label)}</b><i>${esc(item.desc)}</i>
      </button>`).join('')}
    </div>
  </div>`;
}

function cloudHelpSheet() {
  openSheet({
    title: '雲端同步與 Firebase 設定',
    content: `<div class="cloud-help">
      <p class="small muted" style="margin:-4px 0 10px">預設不需要金鑰：所有功能都能在本機示範。填入 Firebase 設定後，同一份 store 會同步到 <code>users/{uid}.state</code>。</p>
      <ol class="small">
        <li>建立 Firebase 專案，啟用 Authentication 的 Email/Password 與 Firestore。</li>
        <li>在 <code>web/js/config.js</code> 填入 firebase 設定，並把 <code>backend</code> 改為 <code>'firebase'</code>。</li>
        <li>在 Firestore 規則限制使用者只能讀寫自己的文件（範例）：</li>
      </ol>
      <pre class="code-block">rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null
        &amp;&amp; request.auth.uid == uid;
    }
  }
}</pre>
      <p class="small faint">這是單一狀態文件的 MVP；正式多使用者版本建議拆成 notes、claims、redemptions 等集合，並把治理與核銷搬到伺服器。</p>
      <p class="small faint">未設定或連線失敗時會自動留在本機模式，不會影響既有功能。</p>
    </div>`,
  });
}

function cloudAuthSheet(mode = 'signin') {
  openSheet({
    title: '雲端帳號',
    content: `<div class="cloud-auth">
      <div class="chip-row" style="margin-bottom:12px">
        <button class="chip" type="button" data-mode="signin" aria-pressed="${mode === 'signin'}">登入</button>
        <button class="chip" type="button" data-mode="signup" aria-pressed="${mode === 'signup'}">註冊</button>
      </div>
      <label class="field"><span>Email</span><input class="input" id="cloud-email" type="email" autocomplete="email" placeholder="you@example.com" /></label>
      <label class="field mt-8"><span>密碼（至少 6 碼）</span><input class="input" id="cloud-password" type="password" autocomplete="current-password" placeholder="••••••" /></label>
      <p class="small faint" style="margin:8px 0 0" id="cloud-auth-hint">${mode === 'signin' ? '登入後會下載你的雲端資料。' : '註冊後會把這台裝置的資料上傳成第一份備份。'}</p>
      <button class="btn primary block mt-12" id="cloud-submit" type="button">${mode === 'signin' ? '登入' : '建立帳號'}</button>
      <p class="small faint center" style="margin:10px 0 0">示範站預設沒有 Firebase 金鑰；未設定時此表單不會送出任何資料。</p>
    </div>`,
    onMount(body, close) {
      let current = mode;
      const emailEl = body.querySelector('#cloud-email');
      const passwordEl = body.querySelector('#cloud-password');
      const hint = body.querySelector('#cloud-auth-hint');
      const submit = body.querySelector('#cloud-submit');
      body.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.onclick = () => {
          current = btn.dataset.mode;
          body.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
          hint.textContent = current === 'signin' ? '登入後會下載你的雲端資料。' : '註冊後會把這台裝置的資料上傳成第一份備份。';
          submit.textContent = current === 'signin' ? '登入' : '建立帳號';
        };
      });
      submit.onclick = async () => {
        const email = emailEl.value.trim();
        const password = passwordEl.value;
        if (!email || !password) { toast('請填寫 Email 與密碼', 'warn'); return; }
        submit.disabled = true;
        submit.textContent = '處理中…';
        const result = current === 'signin'
          ? await signInCloud({ email, password })
          : await signUpCloud({ email, password });
        submit.disabled = false;
        submit.textContent = current === 'signin' ? '登入' : '建立帳號';
        if (!result.ok) { toast(result.reason || '雲端操作失敗', 'warn', 4200); return; }
        toast(current === 'signin' ? '已登入並同步雲端資料' : '帳號已建立，資料已備份', 'ok', 3200);
        close();
        refresh();
      };
    },
  });
}

function cloudCardHTML(status = cloudStatus()) {
  const configured = status.configured;
  const ready = status.kind === 'firebase';
  const user = status.user;
  const cloud = status;
  return `<div class="card cloud-card">
    <div class="row">
      <span class="cloud-icon">${ready ? '☁️' : '💾'}</span>
      <div class="grow">
        <b>${ready ? 'Firebase 雲端同步' : '本機示範模式'}</b>
        <span class="small faint">${ready
          ? (user ? `已登入 ${esc(user.email || user.uid)}` : '已設定 Firebase，尚未登入')
          : configured ? '已填入設定，但 Firebase 尚未就緒' : '資料只存在這台裝置的 localStorage'}</span>
      </div>
      <span class="badge ${ready && user ? 'ok' : 'warn'}">${ready && user ? '已連線' : '本機'}</span>
    </div>
    ${cloud.error ? `<p class="small danger-text" style="margin:8px 0 0">${esc(cloud.error)}</p>` : ''}
    <div class="cloud-meta">
      <span>後端：${esc(cloud.kind)}</span>
      <span>${cloud.lastSyncAt ? `上次同步 ${timeAgo(cloud.lastSyncAt)}` : '尚未同步'}</span>
      <span>狀態：${esc(cloud.note || '正常')}</span>
    </div>
    <div class="row mt-12" style="gap:8px;flex-wrap:wrap">
      ${ready && !user ? '<button class="btn small primary" id="cloud-auth" type="button">登入 / 註冊</button>' : ''}
      ${ready && user ? '<button class="btn small primary" id="cloud-push" type="button">上傳到雲端</button>' : ''}
      ${ready && user ? '<button class="btn small ghost" id="cloud-pull" type="button">從雲端下載</button>' : ''}
      ${ready && user ? '<button class="btn small ghost" id="cloud-signout" type="button">登出雲端</button>' : ''}
      <button class="btn small ghost" id="cloud-help" type="button">設定說明</button>
    </div>
    <p class="small faint" style="margin:8px 0 0">${ready
      ? '同步採單一狀態文件 MVP；治理與核銷正式版需移到伺服器。'
      : '未設定 Firebase 時不會載入外部 SDK，也不會產生錯誤；所有功能照常可用。'}</p>
  </div>`;
}

export function renderProfile(root) {
  const state = getState();
  const user = state.user;
  const stats = statsForUser();
  const level = levelInfo();
  const streak = streakCount();
  const badges = badgesForUser();
  const unlocked = badges.filter((b) => b.unlocked);
  const saved = savedNotes();
  const interestItems = (user.interests || [])
    .map((id) => INTERESTS.find((i) => i.id === id))
    .filter(Boolean);
  const shareUrl = `${location.origin}${location.pathname}${location.search}`;
  const install = installState();
  const admin = adminStats();
  const adminPending = admin.pending + admin.reports + admin.appeals + admin.quarantined;
  const claims = myCouponClaims();
  const cloud = cloudStatus();
  const demoRole = currentDemoRole();
  const role = roleOf(demoRole);

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">我的</div>
        <h1 class="title">個人頁面</h1>
      </div>
      <span class="badge ${user.email ? 'ok' : 'warn'}">${user.email ? '校內信箱已驗證（示範）' : '訪客模式'}</span>
    </header>

    <div class="profile-hero">
      ${avatarHTML(user.avatar, 76)}
      <div class="grow">
        <h2>${esc(user.nickname)}</h2>
        <p class="mail">${user.email ? esc(user.email) : '未綁定校內信箱'}</p>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <span class="badge brand">Lv.${level.level} ${esc(level.title)}</span>
          <span class="badge">🔥 ${streak} 天</span>
          <span class="badge">加入於 ${fmtDate(user.createdAt)}</span>
        </div>
      </div>
    </div>

    <div class="level-card compact">
      <div class="level-head">
        <span class="level-ring">Lv.${level.level}</span>
        <div class="grow">
          <b>${esc(level.title)}</b>
          <span class="small faint">${level.into} / ${level.need} XP · 還差 ${level.toNext} XP 升級</span>
        </div>
        <span class="badge brand">${level.xp} XP</span>
      </div>
      <span class="progress"><i style="width:${Math.round(level.progress * 100)}%"></i></span>
      <a class="level-link" href="#/missions">查看每日任務與排行榜 →</a>
    </div>

    <div class="stats four">
      <div class="stat-box"><b>${stats.notes}</b><span>我的留言</span></div>
      <div class="stat-box"><b>${stats.likes}</b><span>收到的讚</span></div>
      <div class="stat-box"><b>${stats.replies}</b><span>我的回覆</span></div>
      <div class="stat-box"><b>${stats.saved}</b><span>收藏</span></div>
    </div>

    ${install.installed
      ? `<div class="install-card profile-install is-installed"><span class="install-icon">✅</span><div class="grow"><b>已加入主畫面</b><span class="small faint">你正在用 App 模式使用南大分身。</span></div></div>`
      : install.visible
        ? `<div class="install-card profile-install" id="profile-install">
            <span class="install-icon">📲</span>
            <div class="grow"><b>安裝南大分身 App</b><span class="small faint">加到主畫面，全螢幕開啟、離線也能看情報。</span></div>
            <button class="btn small primary" id="profile-install-btn" type="button">${install.canPrompt ? '安裝' : '怎麼裝？'}</button>
          </div>`
        : ''}

    <div class="section-head"><h2>我的優惠券</h2><span class="hint">${claims.length} 張 · 出示核銷碼</span></div>
    ${claims.length
      ? `<div class="my-coupon-list" id="my-coupons">${claims.map(couponClaimHTML).join('')}</div>
         <p class="small faint center" style="margin:8px 0 0">示範合作商家；核銷後狀態會同步到商家後台。</p>`
      : '<div class="empty"><strong>還沒有優惠券</strong>回首頁的「校園優惠券」領取，結帳時出示核銷碼。</div>'}

    <div class="section-head"><h2>徽章</h2><span class="hint">已解鎖 ${unlocked.length}/${badges.length}</span></div>
    <div class="badge-strip">
      ${badges.map((b) => `<div class="badge-pill ${b.unlocked ? 'unlocked' : 'locked'}" title="${esc(b.desc)}">
        <span>${b.unlocked ? b.emoji : '🔒'}</span>${esc(b.name)}
      </div>`).join('')}
    </div>

    <div class="section-head"><h2>我的收藏</h2><span class="hint">${saved.length} 則</span></div>
    ${saved.length
      ? `<div class="note-list" id="saved-list">${saved.map((n) => noteCardHTML(n, { showPlace: true })).join('')}</div>`
      : '<div class="empty"><strong>還沒有收藏</strong>在留言頁點「☆ 收藏」，重要情報就不會漏掉。</div>'}

    <div class="section-head"><h2>我的興趣</h2><button class="btn small ghost" id="edit-interests" type="button">編輯</button></div>
    ${interestItems.length
      ? `<div class="chip-row">${interestItems.map((i) => `<span class="chip static">${i.emoji} ${esc(i.label)}</span>`).join('')}</div>`
      : '<div class="empty" style="padding:20px"><strong>還沒選擇興趣</strong>選幾個興趣，首頁會優先推薦相關留言。</div>'}

    <div class="section-head"><h2>邀請同學</h2><span class="hint">一起讓校園更熱鬧</span></div>
    <div class="card invite-card">
      <div class="invite-emoji">🎁</div>
      <div class="grow">
        <b>邀請一位同學，雙方都獲得獎勵</b>
        <p class="small muted">分享你的邀請連結；同學完成註冊後，你與對方各可獲得 50 XP（示範獎勵）。</p>
      </div>
      <div class="row" style="gap:8px">
        <button class="btn ghost grow" id="invite-copy" type="button">複製連結</button>
        <button class="btn primary grow" id="invite-share" type="button">分享邀請</button>
      </div>
    </div>

    <div class="section-head"><h2>示範身分與雲端</h2><span class="hint">v4 後端與權限</span></div>
    ${roleSwitchHTML()}
    <div class="mt-12">${cloudCardHTML()}</div>

    <div class="section-head"><h2>設定與工具</h2></div>
    <div class="menu">
      <button type="button" id="go-avatar"><span class="ico">🎨</span>編輯我的分身<span class="arrow">›</span></button>
      <button type="button" id="go-missions"><span class="ico">🎯</span>每日任務與排行榜<span class="arrow">Lv.${level.level} ›</span></button>
      <button type="button" id="go-game"><span class="ico">🕹️</span>塗鴉躲貓貓<span class="arrow">最佳 ${state.gameBest} 分 ›</span></button>
      <button type="button" id="go-partners"><span class="ico">🤝</span>企業合作與校園商家<span class="arrow">示範方案 ›</span></button>
      <button type="button" id="go-merchant"><span class="ico">🏪</span>合作商家後台<span class="arrow">成效與核銷 ›</span></button>
      <button type="button" id="go-admin"><span class="ico">🛡️</span>內容治理後台${adminPending ? `<span class="badge danger">${adminPending} 待處理</span>` : ''}<span class="arrow">示範 ›</span></button>
      <button type="button" id="go-pwa"><span class="ico">📲</span>安裝到手機主畫面<span class="arrow">${install.installed ? '已安裝 ›' : '教學 ›'}</span></button>
      <button type="button" id="export"><span class="ico">📤</span>匯出我的資料（JSON）<span class="arrow">›</span></button>
      <button type="button" id="reset"><span class="ico">🔄</span><span class="danger-text">重設示範資料</span><span class="arrow">›</span></button>
      <button type="button" id="logout"><span class="ico">🚪</span><span class="danger-text">登出</span><span class="arrow">›</span></button>
    </div>

    <div class="section-head"><h2>隱私與安全</h2></div>
    <div class="card" style="padding:14px">
      <p class="privacy" style="padding:0">
        <b>相機畫面不上傳。</b>AR 畫面只在你裝置上處理；本機模式不會把任何資料送出瀏覽器。<br/>
        <b>座標抽象化。</b>示範版使用 0–100 的示意座標，不對應真實 GPS。<br/>
        <b>審核與申訴。</b>新留言預設為「審核中」，通過後才公開；被退回或隔離可提出申訴。<br/>
        <b>自動標記。</b>個資、廣告、騷擾與高風險交易會先標記或阻擋；正式版由伺服器執行同一套規則。<br/>
        <b>地理圍籬。</b>教室、宿舍、廁所、行政區與施工區不開放留言。<br/>
        <b>匿名與稽核。</b>匿名留言仍保留管理紀錄；治理與核銷操作都會留下稽核紀錄。<br/>
        <b>雲端。</b>只有填入 Firebase 設定並登入後才會上傳；未設定時完全留在本機。<br/>
        <b>身分顯示。</b>介面僅顯示暱稱，不公開信箱。
      </p>
    </div>

    <div class="section-head"><h2>關於</h2></div>
    <div class="card" style="padding:14px;display:grid;gap:8px">
      <div class="row"><b class="grow">南大分身 NUTN Avatar</b><span class="badge">Web Demo v4.0</span></div>
      <p class="small faint">依《南大分身 NUTN Avatar》專案需求製作的網頁版示範。原專案以 Unity 6 + AR Foundation + ARCore Geospatial + Firebase 開發；本版以純前端重現主要互動流程，資料預設儲存在瀏覽器 localStorage，可切換 Firebase 後端。</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <a class="btn small ghost" href="https://github.com/isofuckungtired/nutn-avatar" target="_blank" rel="noopener noreferrer">GitHub 原始碼 ↗</a>
        <button class="btn small ghost" id="copy-link" type="button">複製本站連結</button>
      </div>
      <p class="small faint">學生自主開發的畢業研究／實作專案，非正式上架產品。</p>
    </div>
  </section>`;

  root.querySelectorAll('#saved-list [data-note]').forEach((el) => {
    el.addEventListener('click', () => { location.hash = `#/note/${el.dataset.note}`; });
  });

  root.querySelector('#go-avatar').onclick = () => { location.hash = '#/avatar'; };
  root.querySelector('#go-missions').onclick = () => { location.hash = '#/missions'; };
  root.querySelector('#go-game').onclick = () => { location.hash = '#/game'; };
  root.querySelector('#go-partners').onclick = () => { location.hash = '#/partners'; };
  root.querySelector('#go-merchant').onclick = () => { location.hash = '#/merchant'; };
  root.querySelector('#go-admin').onclick = () => { location.hash = '#/admin'; };

  root.querySelectorAll('[data-role]').forEach((btn) => {
    btn.onclick = () => {
      if (btn.dataset.role === demoRole) return;
      setDemoRole(btn.dataset.role);
      toast(`已切換為${roleOf(btn.dataset.role).label}，可到治理或商家後台查看`, 'ok', 3000);
      refresh();
    };
  });

  root.querySelectorAll('[data-copy-code]').forEach((btn) => {
    btn.onclick = async () => {
      const ok = await copyText(btn.dataset.copyCode);
      toast(ok ? '已複製核銷碼，出示給店家' : `核銷碼：${btn.dataset.copyCode}`, ok ? 'ok' : 'info', 3000);
    };
  });

  const cloudHelp = root.querySelector('#cloud-help');
  if (cloudHelp) cloudHelp.onclick = () => cloudHelpSheet();

  const cloudAuth = root.querySelector('#cloud-auth');
  if (cloudAuth) cloudAuth.onclick = () => cloudAuthSheet('signin');

  const cloudPush = root.querySelector('#cloud-push');
  if (cloudPush) {
    cloudPush.onclick = async () => {
      cloudPush.disabled = true;
      const result = await pushCloud();
      cloudPush.disabled = false;
      if (!result.ok) { toast(result.reason || '上傳失敗', 'warn', 3600); return; }
      toast('已上傳到雲端', 'ok');
      refresh();
    };
  }

  const cloudPull = root.querySelector('#cloud-pull');
  if (cloudPull) {
    cloudPull.onclick = async () => {
      const yes = await askConfirm('從雲端下載會覆蓋這台裝置目前的資料，確定要繼續嗎？', {
        title: '從雲端下載',
        okText: '下載並覆蓋',
        danger: true,
      });
      if (!yes) return;
      const result = await pullCloud();
      if (!result.ok) { toast(result.reason || '下載失敗', 'warn', 3600); return; }
      toast('已下載雲端資料', 'ok');
      refresh();
    };
  }

  const cloudSignOut = root.querySelector('#cloud-signout');
  if (cloudSignOut) {
    cloudSignOut.onclick = async () => {
      const result = await signOutCloud();
      if (!result.ok) { toast(result.reason || '登出失敗', 'warn'); return; }
      toast('已登出雲端帳號，本機資料保留', 'info');
      refresh();
    };
  }

  const goPwa = root.querySelector('#go-pwa');
  if (goPwa) {
    goPwa.onclick = async () => {
      if (install.installed) { toast('已經加入主畫面了，謝謝你！', 'ok'); return; }
      const result = await promptInstall();
      if (result.ok) { toast('正在安裝南大分身…', 'ok'); dismissInstall(); return; }
      if (result.ios || result.manual || !result.ok) openInstallHelp();
    };
  }

  const installBtn = root.querySelector('#profile-install-btn');
  if (installBtn) {
    installBtn.onclick = async () => {
      const result = await promptInstall();
      if (result.ok) { toast('正在安裝南大分身…', 'ok'); return; }
      if (result.ios || result.manual) openInstallHelp();
      else toast(result.reason || '此瀏覽器暫不支援自動安裝', 'warn');
    };
    const off = onInstallChange((snap) => {
      if (snap.installed) { off(); refresh(); }
    });
  }

  root.querySelector('#edit-interests').onclick = () => {
    const selected = new Set(user.interests || []);
    openSheet({
      title: '編輯我的興趣（最多 6 個）',
      content: `<p class="small muted" style="margin:-4px 0 12px">首頁會依興趣優先顯示相關留言與活動。</p>
        <div class="interest-grid" id="interest-grid">
          ${INTERESTS.map((i) => `<button class="interest-btn ${selected.has(i.id) ? 'on' : ''}" type="button" data-interest="${i.id}" aria-pressed="${selected.has(i.id)}">
            <span>${i.emoji}</span>${esc(i.label)}
          </button>`).join('')}
        </div>
        <button class="btn primary block mt-12" id="save-interests" type="button">儲存興趣</button>`,
      onMount(body, close) {
        body.querySelector('#interest-grid').addEventListener('click', (e) => {
          const btn = e.target.closest('[data-interest]');
          if (!btn) return;
          const id = btn.dataset.interest;
          if (selected.has(id)) selected.delete(id);
          else if (selected.size >= 6) { toast('最多選擇 6 個興趣', 'warn'); return; }
          else selected.add(id);
          btn.classList.toggle('on', selected.has(id));
          btn.setAttribute('aria-pressed', String(selected.has(id)));
        });
        body.querySelector('#save-interests').onclick = () => {
          updateUser({ interests: [...selected] });
          toast('已更新興趣', 'ok');
          close();
          refresh();
        };
      },
    });
  };

  const doShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: '南大分身 NUTN Avatar',
          text: '一起把留言與分身留在南大校園吧！',
          url: shareUrl,
        });
        return;
      } catch {
        /* 使用者取消 */
      }
    }
    const ok = await copyText(shareUrl);
    toast(ok ? '已複製邀請連結，快傳給同學！' : `邀請連結：${shareUrl}`, ok ? 'ok' : 'info', 4200);
  };

  root.querySelector('#invite-copy').onclick = async () => {
    const ok = await copyText(shareUrl);
    toast(ok ? '已複製邀請連結（示範獎勵 +50 XP）' : `邀請連結：${shareUrl}`, ok ? 'ok' : 'info', 3600);
  };
  root.querySelector('#invite-share').onclick = doShare;

  root.querySelector('#export').onclick = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nutn-avatar-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('已匯出資料', 'ok');
  };

  root.querySelector('#reset').onclick = async () => {
    const yes = await askConfirm('這會清空你在這台裝置上的所有留言與分身設定，並回到初始示範資料。', {
      title: '重設示範資料',
      okText: '重設',
      danger: true,
    });
    if (!yes) return;
    resetDemo();
    toast('已重設示範資料', 'info');
    if (location.hash === '#/explore') refresh();
    else location.hash = '#/explore';
  };

  root.querySelector('#logout').onclick = async () => {
    const yes = await askConfirm('登出後本機資料仍會保留，下次可重新建立身分。', { okText: '登出', danger: true });
    if (!yes) return;
    logout();
    toast('已登出', 'info');
    refresh();
  };

  root.querySelector('#copy-link').onclick = async () => {
    const ok = await copyText(shareUrl);
    toast(ok ? '已複製本站連結' : `本站連結：${shareUrl}`, ok ? 'ok' : 'info', 4200);
  };
}
