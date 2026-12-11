import {
  exportData,
  getState,
  logout,
  resetDemo,
  statsForUser,
} from '../store.js';
import { askConfirm, avatarHTML, esc, fmtDate, refresh, toast } from '../ui.js';

export function renderProfile(root) {
  const state = getState();
  const user = state.user;
  const stats = statsForUser();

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
        <span class="badge brand">加入於 ${fmtDate(user.createdAt)}</span>
      </div>
    </div>

    <div class="stats">
      <div class="stat-box"><b>${stats.notes}</b><span>我的留言</span></div>
      <div class="stat-box"><b>${stats.likes}</b><span>收到的讚</span></div>
      <div class="stat-box"><b>${stats.replies}</b><span>我的回覆</span></div>
    </div>

    <div class="section-head"><h2>設定與工具</h2></div>
    <div class="menu">
      <button type="button" id="go-avatar"><span class="ico">🎨</span>編輯我的分身<span class="arrow">›</span></button>
      <button type="button" id="go-game"><span class="ico">🕹️</span>塗鴉躲貓貓<span class="arrow">最佳 ${state.gameBest} 分 ›</span></button>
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
        <b>身分顯示。</b>介面僅顯示暱稱，不公開信箱。
      </p>
    </div>

    <div class="section-head"><h2>關於</h2></div>
    <div class="card" style="padding:14px;display:grid;gap:8px">
      <div class="row"><b class="grow">南大分身 NUTN Avatar</b><span class="badge">Web Demo v1.0</span></div>
      <p class="small faint">依《南大分身 NUTN Avatar》專案需求製作的網頁版示範。原專案以 Unity 6 + AR Foundation + ARCore Geospatial + Firebase 開發；本版以純前端重現主要互動流程，資料儲存在瀏覽器 localStorage。</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <a class="btn small ghost" href="https://github.com/isofuckungtired/nutn-avatar" target="_blank" rel="noopener noreferrer">GitHub 原始碼 ↗</a>
        <button class="btn small ghost" id="copy-link" type="button">複製本站連結</button>
      </div>
      <p class="small faint">學生自主開發的畢業研究／實作專案，非正式上架產品。</p>
    </div>
  </section>`;

  root.querySelector('#go-avatar').onclick = () => { location.hash = '#/avatar'; };
  root.querySelector('#go-game').onclick = () => { location.hash = '#/game'; };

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
    const url = `${location.origin}${location.pathname}${location.search}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('已複製本站連結', 'ok');
    } catch {
      toast(`本站連結：${url}`, 'info', 5000);
    }
  };
}
