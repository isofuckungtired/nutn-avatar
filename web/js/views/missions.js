import { INTERESTS } from '../data.js';
import {
  badgesForUser,
  claimAllMissions,
  claimMission,
  getState,
  leaderboard,
  levelInfo,
  missionList,
  statsForUser,
  streakCount,
} from '../store.js';
import { avatarHTML, esc, refresh, toast } from '../ui.js';

export function renderMissions(root) {
  const state = getState();
  const user = state.user;
  const level = levelInfo();
  const stats = statsForUser();
  const streak = streakCount();
  const missions = missionList();
  const badges = badgesForUser();
  const board = leaderboard();
  const claimable = missions.filter((m) => m.done && !m.claimed);
  const interestLabels = (user.interests || [])
    .map((id) => INTERESTS.find((i) => i.id === id))
    .filter(Boolean);
  const unlocked = badges.filter((b) => b.unlocked).length;

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">每日成長</div>
        <h1 class="title">任務與排行榜</h1>
        <p class="subtitle">每天一點小動作，累積你的校園影響力。</p>
      </div>
      <button class="icon-btn" id="missions-back" type="button" aria-label="返回探索">✕</button>
    </header>

    <div class="level-card">
      <div class="level-head">
        <span class="level-ring big">Lv.${level.level}</span>
        <div class="grow">
          <b>${esc(level.title)}</b>
          <span class="small faint">總經驗 ${level.xp} XP · 還差 ${level.toNext} XP 升級</span>
        </div>
        <span class="badge brand">🔥 ${streak} 天</span>
      </div>
      <span class="progress"><i style="width:${Math.round(level.progress * 100)}%"></i></span>
      <div class="level-meta">
        <span><b>${level.into}</b> / ${level.need} XP</span>
        <span>${streak > 1 ? `連續活躍 ${streak} 天，繼續保持！` : '今天簽到或留言就能開始連續紀錄'}</span>
      </div>
    </div>

    <div class="stats" style="margin-top:14px">
      <div class="stat-box"><b>${stats.notes}</b><span>我的留言</span></div>
      <div class="stat-box"><b>${stats.likes}</b><span>收到的讚</span></div>
      <div class="stat-box"><b>${stats.checkins}</b><span>簽到地點</span></div>
      <div class="stat-box"><b>${stats.saved}</b><span>收藏</span></div>
    </div>

    <div class="section-head">
      <h2>今日任務</h2>
      <span class="hint">${missions.filter((m) => m.done).length}/${missions.length} 完成</span>
    </div>
    <div class="mission-list">
      ${missions.map((m) => {
        const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
        const stateText = m.claimed ? '已領取' : m.done ? `+${m.xp} XP` : `${m.progress}/${m.target}`;
        return `<div class="mission ${m.done ? 'done' : ''} ${m.claimed ? 'claimed' : ''}">
          <span class="mission-emoji">${m.emoji}</span>
          <div class="grow">
            <div class="row" style="gap:8px">
              <b class="grow">${esc(m.label)}</b>
              <span class="mission-xp">+${m.xp} XP</span>
            </div>
            <span class="progress"><i style="width:${pct}%"></i></span>
            <span class="small faint">${stateText}</span>
          </div>
          <button class="btn small ${m.claimed ? 'ghost' : m.done ? 'primary' : 'ghost'}" type="button"
            data-claim="${m.id}" ${m.done && !m.claimed ? '' : 'disabled'}>
            ${m.claimed ? '✓' : m.done ? '領取' : '進行中'}
          </button>
        </div>`;
      }).join('')}
    </div>
    ${claimable.length > 1 ? `<button class="btn soft block mt-12" id="claim-all" type="button">一鍵領取 ${claimable.length} 項任務（+${claimable.reduce((s, m) => s + m.xp, 0)} XP）</button>` : ''}
    <p class="small faint center mt-8">任務每天 00:00 重置，完成後記得回來領取 XP。</p>

    <div class="section-head"><h2>本週排行榜</h2><span class="hint">依 XP、留言與互動計算</span></div>
    <div class="board">
      ${board.map((row) => `<div class="board-row ${row.me ? 'me' : ''}">
        <span class="board-rank ${row.rank <= 3 ? `top${row.rank}` : ''}">${row.rank}</span>
        ${avatarHTML(row.avatar, 38)}
        <div class="grow">
          <b>${esc(row.nickname)}${row.me ? ' <span class="badge brand">你</span>' : ''}</b>
          <span class="small faint">${row.me ? '你的即時積分' : '校園活躍度'}</span>
        </div>
        <b class="board-score">${row.score}</b>
      </div>`).join('')}
    </div>
    <p class="small faint center mt-8">排行榜含示範同學資料，僅供產品展示。</p>

    <div class="section-head"><h2>徽章</h2><span class="hint">已解鎖 ${unlocked}/${badges.length}</span></div>
    <div class="badge-grid">
      ${badges.map((b) => `<div class="badge-card ${b.unlocked ? 'unlocked' : 'locked'}">
        <span class="badge-emoji">${b.unlocked ? b.emoji : '🔒'}</span>
        <b>${esc(b.name)}</b>
        <span class="small faint">${esc(b.desc)}</span>
      </div>`).join('')}
    </div>

    ${interestLabels.length ? `<div class="section-head"><h2>你的興趣</h2><span class="hint">影響首頁推薦</span></div>
      <div class="chip-row">
        ${interestLabels.map((i) => `<span class="chip static">${i.emoji} ${esc(i.label)}</span>`).join('')}
      </div>
      <a class="btn ghost block mt-12" href="#/profile">在個人頁調整興趣與分身 →</a>` : ''}

    <div class="section-head"><h2>如何獲得 XP</h2></div>
    <div class="card" style="padding:14px;display:grid;gap:8px">
      <div class="row"><span class="grow">📍 校園簽到</span><b>+5 XP</b></div>
      <div class="row"><span class="grow">✍️ 發布留言任務</span><b>+30 XP</b></div>
      <div class="row"><span class="grow">💬 回覆留言任務</span><b>+20 XP</b></div>
      <div class="row"><span class="grow">🎮 玩一局躲貓貓</span><b>+10 XP 起</b></div>
      <p class="small faint">連續活躍天數會顯示在個人頁與首頁，未來可兌換合作商家優惠。</p>
    </div>
  </section>`;

  root.querySelector('#missions-back').onclick = () => { location.hash = '#/explore'; };

  root.querySelectorAll('[data-claim]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const result = claimMission(btn.dataset.claim);
      if (!result.ok) { toast(result.reason, 'warn'); return; }
      toast(`任務完成 +${result.xp} XP`, 'ok');
      refresh();
    });
  });

  const claimAll = root.querySelector('#claim-all');
  if (claimAll) {
    claimAll.onclick = () => {
      const result = claimAllMissions();
      if (!result.count) { toast('目前沒有可領取的任務', 'info'); return; }
      toast(`已領取 ${result.count} 項任務，+${result.xp} XP`, 'ok');
      refresh();
    };
  }
}
