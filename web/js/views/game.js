import { avatarSVG, randomAvatar } from '../avatar.js';
import { getState, recordGame } from '../store.js';
import { esc, refresh, toast } from '../ui.js';

const SPOTS = [
  { left: 16, top: 24, rot: -8 },
  { left: 42, top: 18, rot: 5 },
  { left: 71, top: 27, rot: -4 },
  { left: 27, top: 48, rot: 7 },
  { left: 55, top: 45, rot: -6 },
  { left: 82, top: 52, rot: 4 },
  { left: 20, top: 71, rot: -3 },
  { left: 49, top: 70, rot: 8 },
  { left: 76, top: 75, rot: -7 },
];

const GRAFFITI = [
  { text: 'NUTN', left: 8, top: 9, size: 30, color: '#5b6bff' },
  { text: '南大', left: 58, top: 7, size: 34, color: '#22d3ee' },
  { text: 'AR', left: 70, top: 62, size: 44, color: '#f472b6' },
  { text: '2026', left: 10, top: 56, size: 26, color: '#fbbf24' },
  { text: '塗鴉', left: 38, top: 83, size: 24, color: '#34d399' },
];

export function renderGame(root) {
  let timer = null;
  let running = false;
  let found = 0;
  let score = 0;
  let time = 25;
  let startAt = 0;
  let hidden = new Set();

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">期間限定 · 規劃中玩法</div>
        <h1 class="title">塗鴉躲貓貓</h1>
        <p class="subtitle">找出 3 個偽裝在塗鴉牆裡的化身。</p>
      </div>
      <a class="icon-btn" href="#/explore" aria-label="回探索">←</a>
    </header>

    <div class="game-scene" id="scene">
      <div class="game-hud">
        <span class="game-chip" id="hud-found">0 / 3</span>
        <span class="game-chip time" id="hud-time">25.0s</span>
        <span class="game-chip" id="hud-score">0 分</span>
      </div>
      <div id="scene-inner"></div>
      <div id="result-layer"></div>
    </div>

    <div class="card mt-12" style="padding:14px;display:grid;gap:6px">
      <div class="row"><b class="grow">玩法</b><span class="badge">最佳 ${getState().gameBest} 分</span></div>
      <p class="small faint">在限時 25 秒內找出 3 個化身。點錯會扣 15 分，全部找到可獲得時間獎勵。這是 README 中「塗鴉躲貓貓」的網頁版概念示範。</p>
    </div>
  </section>`;

  const scene = root.querySelector('#scene');
  const inner = root.querySelector('#scene-inner');
  const resultLayer = root.querySelector('#result-layer');
  const hudFound = root.querySelector('#hud-found');
  const hudTime = root.querySelector('#hud-time');
  const hudScore = root.querySelector('#hud-score');

  const updateHud = () => {
    hudFound.textContent = `${found} / 3`;
    hudScore.textContent = `${score} 分`;
    hudTime.textContent = `${Math.max(0, time).toFixed(1)}s`;
  };

  const buildScene = () => {
    const indexes = SPOTS.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 3);
    hidden = new Set(indexes);
    const paint = ['#5b6bff', '#22d3ee', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb7185', '#38bdf8', '#f59e0b'];
    inner.innerHTML = `<div class="game-wall">
        ${GRAFFITI.map((g) => `<span class="graffiti" style="left:${g.left}%;top:${g.top}%;font-size:${g.size}px;color:${g.color}">${g.text}</span>`).join('')}
      </div>
      ${SPOTS.map((spot, i) => `<button class="game-spot ${hidden.has(i) ? '' : 'decoy'}" type="button" data-spot="${i}"
        style="left:${spot.left}%;top:${spot.top}%;--rot:${spot.rot}deg"
        aria-label="${hidden.has(i) ? '檢查位置' : '塗鴉'} ${i + 1}">
        ${hidden.has(i)
          ? `<span class="ava" style="--s:48px">${avatarSVG(randomAvatar())}</span>`
          : `<span class="game-blob" style="--c:${paint[i]};--r:${spot.rot * 2}deg"></span>`}
      </button>`).join('')}`;
  };

  const showStart = () => {
    resultLayer.innerHTML = `<div class="game-result">
      <div>
        <div style="font-size:42px;margin-bottom:4px">🎨</div>
        <h3>準備好了嗎？</h3>
        <p>25 秒內找出 3 個化身<br/>點錯會扣分，全部找到有時間獎勵</p>
        <button class="btn primary" id="start-btn" type="button">開始挑戰</button>
      </div>
    </div>`;
    resultLayer.querySelector('#start-btn').onclick = start;
  };

  const start = () => {
    clearInterval(timer);
    found = 0;
    score = 0;
    time = 25;
    running = true;
    startAt = Date.now();
    buildScene();
    updateHud();
    resultLayer.innerHTML = '';
    timer = setInterval(() => {
      time = Math.max(0, 25 - (Date.now() - startAt) / 1000);
      updateHud();
      if (time <= 0) finish(false);
    }, 100);
  };

  const finish = (won) => {
    if (!running) return;
    running = false;
    clearInterval(timer);
    timer = null;
    const bonus = won ? Math.ceil(time) * 5 : 0;
    if (bonus) score += bonus;
    const isBest = recordGame(score);
    updateHud();
    resultLayer.innerHTML = `<div class="game-result">
      <div>
        <div style="font-size:42px;margin-bottom:4px">${won ? '🎉' : '⏰'}</div>
        <h3>${won ? '全部找到了！' : '時間到！'}</h3>
        <p>找到 ${found} / 3 個化身 · 得分 <b style="color:#fff">${score}</b>
          ${bonus ? `<br/>時間獎勵 +${bonus}` : ''}
          ${isBest ? '<br/><span style="color:#ffdc8a">🏆 刷新最佳紀錄！</span>' : `<br/>最佳紀錄 ${getState().gameBest} 分`}</p>
        <div class="row" style="gap:8px;justify-content:center">
          <button class="btn ghost" id="again-btn" type="button">再玩一次</button>
          <a class="btn primary" href="#/explore">回探索</a>
        </div>
      </div>
    </div>`;
    resultLayer.querySelector('#again-btn').onclick = () => { showStart(); };
  };

  scene.addEventListener('click', (e) => {
    if (!running) return;
    const spot = e.target.closest('.game-spot');
    if (!spot || spot.classList.contains('found')) return;
    const index = Number(spot.dataset.spot);
    if (hidden.has(index)) {
      spot.classList.add('found');
      found += 1;
      score += 100;
      updateHud();
      if (found === 3) setTimeout(() => finish(true), 320);
    } else {
      score = Math.max(0, score - 15);
      scene.classList.add('game-miss');
      setTimeout(() => scene.classList.remove('game-miss'), 420);
      updateHud();
    }
  });

  buildScene();
  updateHud();
  showStart();

  return () => {
    clearInterval(timer);
    timer = null;
  };
}
