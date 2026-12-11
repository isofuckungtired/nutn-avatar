import { INTERESTS } from '../data.js';
import { noteCardHTML } from '../note-card.js';
import { adminStats, badgesForUser, exportData, getState, levelInfo, logout, resetDemo, savedNotes, statsForUser, streakCount, updateUser } from '../store.js';
import { dismissInstall, installState, onInstallChange, openInstallHelp, promptInstall } from '../pwa.js';
import { askConfirm, avatarHTML, copyText, esc, fmtDate, openSheet, refresh, toast } from '../ui.js';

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
  const adminPending = admin.pending + admin.reports;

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

    <div class="section-head"><h2>設定與工具</h2></div>
    <div class="menu">
      <button type="button" id="go-avatar"><span class="ico">🎨</span>編輯我的分身<span class="arrow">›</span></button>
      <button type="button" id="go-missions"><span class="ico">🎯</span>每日任務與排行榜<span class="arrow">Lv.${level.level} ›</span></button>
      <button type="button" id="go-game"><span class="ico">🕹️</span>塗鴉躲貓貓<span class="arrow">最佳 ${state.gameBest} 分 ›</span></button>
      <button type="button" id="go-partners"><span class="ico">🤝</span>企業合作與校園商家<span class="arrow">示範方案 ›</span></button>
      <button type="button" id="go-admin"><span class="ico">🛡️</span>內容治理後台${adminPending ? `<span class="badge danger">${adminPending} 待處理</span>` : ''}<span class="arrow">示範 ›</span></button>
      <button type="button" id="go-pwa"><span class="ico">📲</span>安裝到手機主畫面<span class="arrow">${install.installed ? '已安裝 ›' : '教學 ›'}</span></button>
      <button type="button" id="export"><span class="ico">📤</span>匯出我的資料（JSON）<span class="arrow">›</span></button>
      <button type="button" id="reset"><span class="ico">🔄</span><span class="danger-text">重設示範資料</span><span class="arrow">›</span></button>
      <button type="button" id="logout"><span class="ico">🚪</span><span class="danger-text">登出</span><span class="arrow">›</span></button>
    </div>

    <div class="section-head"><h2>隱私與安全</h2></div>
    <div class="card" style="padding:14px">
      <p class="privacy" style="padding:0">
        <b>相機畫面不上傳。</b>AR 畫面只在你裝置上處理；本 Web 版更不會把任何資料送出瀏覽器。<br/>
        <b>座標抽象化。</b>示範版使用 0–100 的示意座標，不對應真實 GPS。<br/>
        <b>審核機制。</b>新留言預設為「審核中」，通過後才公開；示範版提供模擬審核按鈕。<br/>
        <b>地理圍籬。</b>教室、宿舍、廁所、行政區與施工區不開放留言。<br/>
        <b>匿名與檢舉。</b>匿名留言仍保留管理紀錄；任何留言都可檢舉，交由管理員處理。<br/>
        <b>身分顯示。</b>介面僅顯示暱稱，不公開信箱。
      </p>
    </div>

    <div class="section-head"><h2>關於</h2></div>
    <div class="card" style="padding:14px;display:grid;gap:8px">
      <div class="row"><b class="grow">南大分身 NUTN Avatar</b><span class="badge">Web Demo v3.0</span></div>
      <p class="small faint">依《南大分身 NUTN Avatar》專案需求製作的網頁版示範。原專案以 Unity 6 + AR Foundation + ARCore Geospatial + Firebase 開發；本版以純前端重現主要互動流程，資料儲存在瀏覽器 localStorage。</p>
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
  root.querySelector('#go-admin').onclick = () => { location.hash = '#/admin'; };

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
